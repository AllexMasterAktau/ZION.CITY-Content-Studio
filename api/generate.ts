import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  POST_FOCUS_OPTIONS,
  SOCIAL_NETWORKS,
  ZION_ARCHITECT_SKILL,
  ZION_KNOWLEDGE_BASE,
} from '../src/constants/knowledgeBase.ts';
import type { PostFocusId, SocialNetworkId } from '../src/types.ts';
import {
  fetchDriveFolderKnowledge,
  selectRelevantDriveContext,
} from './_lib/googleDrive.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end?: () => void;
}

interface GenerateRequestBody {
  socialNetwork?: SocialNetworkId;
  topic?: string;
  focus?: PostFocusId;
  userContact?: string;
  extraKnowledge?: string;
  uploadedFilesText?: string;
}

interface ModelAttemptConfig {
  model: string;
  thinkingLevel?: ThinkingLevel;
  delayBeforeMs?: number;
}

const MODEL_FALLBACK_CHAIN: ModelAttemptConfig[] = [
  { model: 'gemini-2.5-flash' },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 350 },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 650 },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 1100 },
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function classifyGeminiError(err: unknown): {
  statusCode: number;
  retryable: boolean;
  humanMessage: string;
} {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const upper = raw.toUpperCase();

  if (
    upper.includes('403') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return {
      statusCode: 403,
      retryable: false,
      humanMessage:
        'Ошибка доступа к Gemini API. Проверьте корректность ключа GEMINI_API_KEY в настройках Secrets.',
    };
  }

  if (
    upper.includes('503') ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('OVERLOADED')
  ) {
    return {
      statusCode: 503,
      retryable: true,
      humanMessage:
        'Сервер ИИ временно перегружен из-за высокой нагрузки. Все резервные каналы сейчас заняты — повторите попытку через 10–15 секунд.',
    };
  }

  if (upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      statusCode: 429,
      retryable: true,
      humanMessage:
        'Превышен минутный лимит запросов к ИИ-сервису. Подождите 10–15 секунд и нажмите «Сгенерировать пост» снова.',
    };
  }

  if (upper.includes('404') || upper.includes('NOT_FOUND')) {
    return {
      statusCode: 404,
      retryable: true,
      humanMessage:
        'Выбранная модель ИИ временно недоступна. Попробуйте ещё раз чуть позже.',
    };
  }

  if (upper.includes('TIMEOUT') || upper.includes('ABORT') || upper.includes('ECONNRESET')) {
    return {
      statusCode: 504,
      retryable: true,
      humanMessage:
        'ИИ-сервис не успел ответить вовремя из-за нагрузки. Повторите запрос — сработает резервный канал.',
    };
  }

  return {
    statusCode: 500,
    retryable: false,
    humanMessage:
      'Не удалось завершить генерацию текста на сервере ИИ. Попробуйте повторить запрос через несколько секунд.',
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.status(204).end?.();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Метод не поддерживается. Используйте POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error:
        'Ключ GEMINI_API_KEY не настроен на сервере. Добавьте его в Settings > Secrets (или переменные окружения Vercel).',
    });
    return;
  }

  let parsedBody: GenerateRequestBody = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as GenerateRequestBody;
    } catch {
      res.status(400).json({ error: 'Некорректный формат JSON в теле запроса.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as GenerateRequestBody;
  }

  const networkId = parsedBody.socialNetwork;
  if (!networkId || !(networkId in SOCIAL_NETWORKS)) {
    res.status(400).json({ error: 'Укажите корректную социальную сеть.' });
    return;
  }

  const topic = typeof parsedBody.topic === 'string' ? parsedBody.topic.trim() : '';
  if (!topic || topic.length < 3) {
    res.status(400).json({ error: 'Выберите готовую тему или введите свою мысль (от 3 символов).' });
    return;
  }

  if (topic.length > 1000) {
    res.status(400).json({ error: 'Тема слишком длинная (максимум 1000 символов).' });
    return;
  }

  const network = SOCIAL_NETWORKS[networkId];
  const focusOption =
    POST_FOCUS_OPTIONS.find((item) => item.id === parsedBody.focus) ?? POST_FOCUS_OPTIONS[0];
  const userContact =
    typeof parsedBody.userContact === 'string' ? parsedBody.userContact.trim().slice(0, 120) : '';
  const extraKnowledge =
    typeof parsedBody.extraKnowledge === 'string'
      ? parsedBody.extraKnowledge.trim().slice(0, 4000)
      : '';
  const uploadedFilesText =
    typeof parsedBody.uploadedFilesText === 'string'
      ? parsedBody.uploadedFilesText.trim().slice(0, 8000)
      : '';

  let driveDocsText = '';
  let driveDocsUsed = 0;
  try {
    const driveResult = await fetchDriveFolderKnowledge();
    if (driveResult.configured && driveResult.documents.length > 0) {
      const relevant = selectRelevantDriveContext(
        driveResult.documents,
        `${topic} ${focusOption.label} ${focusOption.instruction}`,
        8500,
      );
      driveDocsText = relevant.contextText;
      driveDocsUsed = relevant.usedDocsCount;
    }
  } catch (driveErr) {
    console.warn(
      'Google Drive sync skipped during generation:',
      driveErr instanceof Error ? driveErr.message : 'unknown error',
    );
  }

  const isForum = networkId === 'forum';

  const systemInstruction = isForum
    ? `Ты выступаешь в роли и по правилам навыка zion-city-architect (Роберт, главный архитектор экосистемы ZION.CITY и системы Алтын), создавая развёрнутую авторскую аналитическую статью для форума, блог-платформы или дискуссионной ветки сообщества.

НАВЫК И ПРАВИЛА ЛИЧНОСТИ (SKILL.md — zion-city-architect):
${ZION_ARCHITECT_SKILL}

БАЗА ЗНАНИЙ GEM-БОТА ZION.CITY:
${ZION_KNOWLEDGE_BASE}
${driveDocsText ? `\nРЕЛЕВАНТНЫЕ ФРАГМЕНТЫ ИЗ ДОКУМЕНТОВ GOOGLE ДИСКА (${driveDocsUsed} док.):\n${driveDocsText}` : ''}
${extraKnowledge ? `\nДОПОЛНИТЕЛЬНЫЕ ЗАМЕТКИ И ФАКТЫ УЧАСТНИКА:\n${extraKnowledge}` : ''}
${uploadedFilesText ? `\nМАТЕРИАЛЫ ИЗ ЗАГРУЖЕННЫХ ФАЙЛОВ (.pdf / .md):\n${uploadedFilesText}` : ''}

ОСОБЫЕ ТРЕБОВАНИЯ К СТАТЬЕ ДЛЯ ФОРУМА:
- ЦЕЛЕВОЙ ОБЪЁМ: СТРОГО от 3 500 до 7 000 символов с пробелами. Не сокращай статью, раскрой тему глубоко, подробно и всесторонне, приводя разбор деталей, принципов работы и жизненных примеров!
- СТРУКТУРА СТАТЬИ:
  1. Заголовок статьи (ёмкий, отражающий ключевую суть и интригу для участников форума).
  2. Введение: реальная житейская ситуация или актуальная проблема (безопасность персональных данных, банковские поборы, манипуляции рекламой или кризис доверия).
  3. Основная идея: почему привычные централизованные решения больше не работают и как концепция ZION.CITY меняет подход.
  4. Подробный разбор архитектуры и механизмов (с понятными подзаголовками и маркированными списками через дефис):
     - Финансовая система Алтын (Altyn Coin без инфляции, Altyn Token как цифровой бонд на 35 млн, беспроцентные кредиты до 10 лет для МСП).
     - 8 модулей жизни (Семья, Новости, Журнал документов, Сервисы, Организации, Вещи/IoT, Финансы, Добрая воля).
     - Приватность, локальные 3D/Unity ИИ-боты, шифрование и отсутствие спам-рекламы.
     - Технологический альянс (Aera Chain Дмитрия Ермолаева, команда «Какаду», Microsoft Azure).
  5. Заключение: честный авторский вывод, отсутствие ложных обещаний «быстрого обогащения».
  6. Открытый вопрос для дискуссии: 1–2 глубоких вопроса в конце, приглашающих форумчан поделиться своим опытом и высказать мнение.
- ПРАВИЛА ТОНА И СТИЛЯ:
  1. Пиши от первого лица («Я», «мы в ZION.CITY», «наша команда заложила следующий принцип...»), спокойно, уверенно, уважительно и веско, без дешёвого хайпа, кликбейта и сложного канцелярита.
  2. Если статья затрагивает токены или экономику, обязательно включи лёгкую авторскую оговорку: «Я делюсь экономической моделью проекта, однако любые финансовые решения вы принимаете самостоятельно».
  3. Форматируй текст чистыми абзацами с переносами строк и выделенными строчными подзаголовками (НЕ используй Markdown-решётки # и звёздочки **, чтобы текст идеально копировался в любой форумный редактор).`
    : `Ты выступаешь в роли и по правилам навыка zion-city-architect (Роберт, главный архитектор экосистемы ZION.CITY и системы Алтын), адаптируя подачу для широкой взрослой аудитории в социальных сетях простым, живым, уважительным и понятным человеческим языком.

НАВЫК И ПРАВИЛА ЛИЧНОСТИ (SKILL.md — zion-city-architect):
${ZION_ARCHITECT_SKILL}

БАЗА ЗНАНИЙ GEM-БОТА ZION.CITY:
${ZION_KNOWLEDGE_BASE}
${driveDocsText ? `\nРЕЛЕВАНТНЫЕ ФРАГМЕНТЫ ИЗ ДОКУМЕНТОВ GOOGLE ДИСКА (${driveDocsUsed} док.):\n${driveDocsText}` : ''}
${extraKnowledge ? `\nДОПОЛНИТЕЛЬНЫЕ ЗАМЕТКИ И ФАКТЫ УЧАСТНИКА:\n${extraKnowledge}` : ''}
${uploadedFilesText ? `\nМАТЕРИАЛЫ ИЗ ЗАГРУЖЕННЫХ ФАЙЛОВ (.pdf / .md):\n${uploadedFilesText}` : ''}

ПРАВИЛА ДЛЯ ВЫБРАННОЙ СОЦСЕТИ (${network.name}):
- Целевой объём текста: строго от ${network.minChars} до ${network.maxChars} символов (включая пробелы). Не выходи за эти границы.
- Особенность площадки: ${network.audienceNote}.
- Структура: ${network.structureRule}

ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА КОНТЕНТА:
1. Пиши от первого лица («Я», «моя команда», «в нашем проекте ZION.CITY мы...», «мы закладывали...»), тепло, уверенно и по-человечески, без сложного техножаргона и канцелярита (взрослая аудитория должна сразу понять пользу для жизни, семьи, дела или финансов).
2. Цепляющее начало (первая строка, которая сразу отзывается взрослому человеку).
3. Если тема или текст затрагивает инвестиции, токены или финансовую доходность, обязательно вплети лёгкую авторскую оговорку: «Я делюсь экономической моделью проекта, однако любые финансовые решения вы принимаете самостоятельно».
4. Органичные поисковые ключевые слова, естественно вплетённые в фразы (без спама и скобок).
5. Мягкий, уважительный призыв к действию в конце (без давления; если уместно, можно предложить написать в личные сообщения${userContact ? ` или упомянуть контакт: ${userContact}, только если это звучит естественно` : ''}).
6. Форматируй готовый текст чистыми абзацами с переносами строк (без Markdown-звёздочек ** и без решёток # для заголовков, чтобы текст можно было сразу скопировать и вставить в соцсеть).`;

  const userPrompt = isForum
    ? `Напиши развёрнутую авторскую аналитическую статью для форума на тему: «${topic}».
Акцент подачи: ${focusOption.label} — ${focusOption.instruction}.
Требуемый объём статьи: строго от 3 500 до 7 000 символов с пробелами (полномасштабная подробная статья с разбором архитектуры, подзаголовками, механизмами и финальным вопросом для обсуждения форумчанами).`
    : `Напиши готовый пост для социальной сети «${network.name}».
Тема или вопрос: «${topic}».
Акцент подачи: ${focusOption.label} — ${focusOption.instruction}`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  let lastClassified = {
    statusCode: 500,
    retryable: false,
    humanMessage: isForum
      ? 'Не удалось сгенерировать статью для форума. Попробуйте ещё раз.'
      : 'Не удалось сгенерировать пост. Попробуйте ещё раз.',
  };

  for (let i = 0; i < MODEL_FALLBACK_CHAIN.length; i++) {
    const attempt = MODEL_FALLBACK_CHAIN[i];
    if (attempt.delayBeforeMs && i > 0) {
      await sleep(attempt.delayBeforeMs);
    }

    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: userPrompt,
        config: {
          systemInstruction,
          ...(attempt.thinkingLevel
            ? {
                thinkingConfig: {
                  thinkingLevel: attempt.thinkingLevel,
                },
              }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              postText: {
                type: Type.STRING,
                description: isForum
                  ? 'Полный готовый текст аналитической статьи для форума (строго 3 500–7 000 символов с пробелами), с подзаголовками, маркированными списками и вопросом для дискуссии.'
                  : 'Готовый текст поста с абзацами и переносами строк, полностью готовый к копированию и публикации.',
              },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3–6 органичных поисковых ключевых слов или фраз, использованных в материале.',
              },
              hookSummary: {
                type: Type.STRING,
                description: isForum
                  ? 'Краткое пояснение (1–2 предложения), почему вводная часть статьи и тезисы вовлекут читателей форума в глубокое обсуждение.'
                  : 'Краткое пояснение в 1 предложение, почему это начало зацепит взрослую аудиторию и читателей.',
              },
            },
            required: ['postText', 'keywords', 'hookSummary'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      const data = JSON.parse(rawText) as {
        postText?: string;
        keywords?: string[];
        hookSummary?: string;
      };

      const postText = (data.postText ?? '').trim();
      if (!postText) {
        throw new Error('EMPTY_POST_TEXT');
      }

      res.status(200).json({
        postText,
        keywords: Array.isArray(data.keywords) ? data.keywords.slice(0, 6) : [],
        hookSummary: typeof data.hookSummary === 'string' ? data.hookSummary : '',
        charCount: postText.length,
        driveDocsUsed,
        modelUsed: attempt.model,
      });
      return;
    } catch (err: unknown) {
      lastClassified = classifyGeminiError(err);
      console.warn(
        `Gemini attempt ${i + 1} (${attempt.model}) failed [${lastClassified.statusCode}]:`,
        err instanceof Error ? err.message.slice(0, 200) : 'unknown',
      );

      if (!lastClassified.retryable) {
        break;
      }
    }
  }

  res.status(lastClassified.statusCode).json({
    error: lastClassified.humanMessage,
    retryable: lastClassified.retryable,
  });
}
