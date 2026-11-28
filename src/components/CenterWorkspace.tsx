import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  FilePlus,
  FileText,
  FolderSync,
  Loader2,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ALL_CONTENT_CHANNELS,
  AUDIENCE_FILTERS,
  READY_TOPICS,
  SOCIAL_NETWORKS,
  SOCIAL_NETWORK_ORDER,
  ZION_ARCHITECT_SKILL,
  ZION_KNOWLEDGE_BASE,
} from '../constants/knowledgeBase';
import type {
  AudienceCategory,
  DriveSyncState,
  KnowledgeFile,
  NetworkPostDraft,
  SavedPost,
  SocialNetworkId,
  WorkspaceSection,
} from '../types';
import { extractFileText } from '../utils/extractFileText';
import { SocialNetworkIcon } from './SocialIcons';

interface CenterWorkspaceProps {
  activeSection: WorkspaceSection;
  activeCategory: AudienceCategory;
  savedPosts: SavedPost[];
  extraKnowledge: string;
  knowledgeFiles: KnowledgeFile[];
  driveState: DriveSyncState;
  draftsByNetwork: Record<SocialNetworkId, NetworkPostDraft>;
  onRefreshDrive: () => void;
  onUpdateExtraKnowledge: (value: string) => void;
  onAddKnowledgeFiles: (files: KnowledgeFile[]) => void;
  onRemoveKnowledgeFile: (id: string) => void;
  onOpenAssistant: (networkId: SocialNetworkId, presetTopic?: string) => void;
  onDeleteSavedPost: (id: string) => void;
  onSelectSection: (section: WorkspaceSection) => void;
}

export function CenterWorkspace({
  activeSection,
  activeCategory,
  savedPosts,
  extraKnowledge,
  knowledgeFiles,
  driveState,
  draftsByNetwork,
  onRefreshDrive,
  onUpdateExtraKnowledge,
  onAddKnowledgeFiles,
  onRemoveKnowledgeFile,
  onOpenAssistant,
  onDeleteSavedPost,
  onSelectSection,
}: CenterWorkspaceProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [quickNetwork, setQuickNetwork] = useState<SocialNetworkId>('telegram');
  const [isParsingFiles, setIsParsingFiles] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [expandedFileId, setExpandedFileId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected || selected.length === 0) return;

    const filesList = Array.from(selected);
    e.target.value = '';

    setIsParsingFiles(true);
    setFileError(null);

    const parsedFiles: KnowledgeFile[] = [];
    const errors: string[] = [];

    for (const file of filesList) {
      try {
        const extracted = await extractFileText(file);
        parsedFiles.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          fileType: extracted.fileType,
          sizeBytes: file.size,
          charCount: extracted.text.length,
          pageCount: extracted.pageCount,
          extractedText: extracted.text,
          addedAt: new Date().toISOString(),
        });
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : `Не удалось прочитать файл «${file.name}».`;
        errors.push(msg);
      }
    }

    if (parsedFiles.length > 0) {
      onAddKnowledgeFiles(parsedFiles);
    }

    if (errors.length > 0) {
      setFileError(errors.join(' '));
    }

    setIsParsingFiles(false);
  };

  const filteredTopics =
    activeCategory === 'all'
      ? READY_TOPICS
      : READY_TOPICS.filter((item) => item.category === activeCategory);

  const activeFilterMeta = AUDIENCE_FILTERS.find((f) => f.id === activeCategory);

  const handleCopySaved = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  if (activeSection === 'saved') {
    return (
      <main className="min-w-0 space-y-6">
        <div className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-[1.625rem] font-bold text-[#0B1F1C]">
                Сохранённые посты
              </h1>
              <p className="mt-1.5 text-[1.125rem] leading-[1.65] text-[#1E3532]">
                Ваши готовые тексты хранятся на этом компьютере. Копируйте их в один клик.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('studio')}
              className="min-w-0 rounded-xl border-2 border-[#7CA69F] bg-[#FAFDFC] hover:bg-[#E6F4F1] text-[1rem] font-bold leading-snug text-center whitespace-normal break-words text-[#0B1F1C] px-4 py-2.5 transition-colors cursor-pointer"
            >
              Вернуться в студию
            </button>
          </div>

          {savedPosts.length === 0 ? (
            <div className="mt-8 py-10 text-center border-t-2 border-[#DCEAE7]">
              <p className="text-[1.25rem] font-bold text-[#0B1F1C]">
                Пока нет сохранённых постов
              </p>
              <p className="mt-2 text-[1.125rem] leading-[1.65] text-[#1E3532] max-w-lg mx-auto">
                Выберите любую соцсеть в студии, сгенерируйте текст с ИИ-ассистентом и нажмите
                «Сохранить пост».
              </p>
              <button
                type="button"
                onClick={() => onOpenAssistant('telegram')}
                className="mt-6 min-w-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] text-white text-[1.0625rem] font-bold leading-snug text-center whitespace-normal px-6 py-3.5 transition-colors cursor-pointer"
              >
                <span>Создать первый пост</span>
              </button>
            </div>
          ) : (
            <div className="mt-6 divide-y-2 divide-[#DCEAE7] border-t-2 border-[#DCEAE7]">
              {savedPosts.map((post) => {
                const isCopied = copiedId === post.id;
                const isForum = post.networkId === 'forum';
                const formattedDate = new Date(post.createdAt).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'short',
                });
                return (
                  <article
                    key={post.id}
                    className={`py-6 first:pt-6 last:pb-1 ${
                      isForum
                        ? 'bg-[#F2F8F7] -mx-4 px-5 my-2.5 rounded-xl border-2 border-[#9BC5BE]'
                        : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2.5 text-[1.0625rem] text-[#1E3532]">
                        {isForum ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0F766E] text-white font-bold text-[0.95rem]">
                            <SocialNetworkIcon id="forum" className="w-4 h-4 shrink-0" />
                            <span>Статья для форума</span>
                          </span>
                        ) : (
                          <span className="font-bold text-[#0A5C55]">{post.networkName}</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-nums font-semibold">
                          {post.postText.length} зн.
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formattedDate}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleCopySaved(post.id, post.postText)}
                          className="min-w-0 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#7CA69F] bg-[#FAFDFC] hover:bg-[#E6F4F1] px-4 py-2 text-[1rem] font-bold leading-snug text-center whitespace-normal text-[#0B1F1C] transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-5 h-5 text-[#0A5C55] shrink-0" />
                              <span className="text-[#0A5C55]">Скопировано</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-5 h-5 shrink-0" />
                              <span>Скопировать</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedPost(post.id)}
                          aria-label="Удалить сохранённый пост"
                          className="min-w-[2.75rem] min-h-[2.75rem] p-2.5 rounded-xl border-2 border-transparent hover:border-[#FCA5A5] text-[#1E3532] hover:text-[#991B1B] hover:bg-[#FEF2F2] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-5 h-5 shrink-0" />
                        </button>
                      </div>
                    </div>

                    <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C] mb-2.5">
                      {post.topic}
                    </h2>
                    <p className="text-[1.25rem] leading-[1.7] text-[#132A27] whitespace-pre-line">
                      {post.postText}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    );
  }

  if (activeSection === 'knowledge') {
    return (
      <main className="min-w-0 space-y-6">
        <div className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-7 space-y-6">
          <div>
            <h1 className="font-display text-[1.625rem] font-bold text-[#0B1F1C]">
              База знаний ZION.CITY и Google Диск
            </h1>
            <p className="mt-2 text-[1.125rem] leading-[1.65] text-[#1E3532]">
              При запуске и при каждой генерации поста ИИ-ассистент подтягивает документы из
              папки Google Диска и опирается на навык{' '}
              <code className="font-mono-nums text-[1rem] bg-[#E6F4F1] border border-[#9BC5BE] px-2 py-0.5 rounded font-semibold text-[#0A5C55]">
                zion-city-architect
              </code>
              , константу{' '}
              <code className="font-mono-nums text-[1rem] bg-[#E6F4F1] border border-[#9BC5BE] px-2 py-0.5 rounded font-semibold text-[#0A5C55]">
                ZION_KNOWLEDGE_BASE
              </code>{' '}
              и ваши загруженные файлы.
            </p>
          </div>

          {/* Живая синхронизация папки Google Диска через сервисный аккаунт */}
          <div className="rounded-2xl border-2 border-[#8FB5AF] bg-[#F7FBFA] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                  <FolderSync className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C]">
                    Папка Google Диска
                  </h2>
                  <p className="text-[1rem] text-[#1E3532] font-mono-nums break-all">
                    ID: {driveState.folderId}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={driveState.status === 'loading'}
                onClick={onRefreshDrive}
                className="min-w-0 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#0F766E] bg-white hover:bg-[#E6F4F1] disabled:opacity-60 text-[#0A5C55] text-[1rem] font-bold leading-snug text-center whitespace-normal px-4 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
              >
                {driveState.status === 'loading' ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                    <span>Обновляем...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-5 h-5 shrink-0" />
                    <span>Обновить с Диска</span>
                  </>
                )}
              </button>
            </div>

            {driveState.status === 'loading' && driveState.files.length === 0 ? (
              <p className="text-[1.0625rem] font-semibold text-[#1E3532]">
                Подключаемся к папке Google Диска через сервисный аккаунт...
              </p>
            ) : driveState.status === 'unconfigured' ? (
              <div className="rounded-xl border-2 border-[#B5D0CB] bg-white p-4 text-[1.0625rem] leading-[1.6] text-[#1E3532]">
                <p className="font-bold text-[#0B1F1C]">
                  Ожидается сервисный ключ Google Drive
                </p>
                <p className="mt-1">
                  Добавьте JSON-ключ сервисного аккаунта в переменную окружения{' '}
                  <code className="font-mono-nums text-[0.95rem] bg-[#EEF4F3] border border-[#B5D0CB] px-1.5 py-0.5 rounded font-semibold">
                    GOOGLE_SERVICE_ACCOUNT_KEY
                  </code>{' '}
                  (в Settings → Secrets или на Vercel) и откройте доступ на чтение к папке{' '}
                  <code className="font-mono-nums text-[0.95rem] bg-[#EEF4F3] border border-[#B5D0CB] px-1.5 py-0.5 rounded font-semibold">
                    {driveState.folderId}
                  </code>
                  .
                </p>
              </div>
            ) : driveState.status === 'error' ? (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] p-5 text-[1.0625rem] leading-[1.6] text-[#991B1B] space-y-2.5"
              >
                <div className="flex items-start gap-2.5 font-bold">
                  <AlertCircle className="w-5 h-5 mt-1 shrink-0" />
                  <span>
                    {driveState.statusCode
                      ? `Ошибка Google Drive API (код ${driveState.statusCode})`
                      : 'Ошибка синхронизации с Google Диском'}
                  </span>
                </div>
                <p className="font-semibold text-[#7F1D1D]">{driveState.message}</p>
                {driveState.serviceAccountEmail && (
                  <p className="text-[1rem] text-[#7F1D1D]">
                    Сервисный аккаунт:{' '}
                    <code className="font-mono-nums bg-white border border-[#FCA5A5] px-1.5 py-0.5 rounded font-semibold">
                      {driveState.serviceAccountEmail}
                    </code>
                  </p>
                )}
                {driveState.activationUrl &&
                  /^https:\/\/console\.(developers|cloud)\.google\.com\//.test(
                    driveState.activationUrl,
                  ) && (
                    <div className="pt-1">
                      <a
                        href={driveState.activationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border-2 border-[#991B1B] bg-white hover:bg-[#FEE2E2] px-4 py-2 text-[1.0625rem] font-bold text-[#991B1B] transition-colors"
                      >
                        <span>Открыть включение Google Drive API</span>
                        <ArrowUpRight className="w-5 h-5 shrink-0" />
                      </a>
                    </div>
                  )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[1.0625rem] text-[#1E3532]">
                  <span className="font-bold text-[#0A5C55]">
                    Синхронизировано документов: {driveState.files.length}
                  </span>
                  {driveState.syncedAt && (
                    <span className="font-mono-nums">
                      Обновлено:{' '}
                      {new Date(driveState.syncedAt).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>

                {driveState.files.length === 0 ? (
                  <p className="text-[1.0625rem] text-[#1E3532] bg-white rounded-xl border-2 border-[#CFE0DD] p-4">
                    В папке Google Диска пока нет доступных текстовых документов.
                  </p>
                ) : (
                  <ul className="divide-y-2 divide-[#DCEAE7] rounded-xl border-2 border-[#B5D0CB] bg-white">
                    {driveState.files.map((df) => (
                      <li
                        key={df.id}
                        className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <span className="font-display text-[1.125rem] font-bold text-[#0B1F1C]">
                          {df.name}
                        </span>
                        <span className="font-mono-nums text-[1rem] font-semibold text-[#0A5C55]">
                          {df.charCount.toLocaleString('ru-RU')} зн.
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C] mb-2.5">
              Навык SKILL.md (zion-city-architect)
            </h2>
            <pre className="rounded-xl border-2 border-[#B5D0CB] bg-[#FAFDFC] p-5 text-[1.125rem] leading-[1.7] text-[#132A27] whitespace-pre-wrap font-sans max-h-80 overflow-y-auto">
              {ZION_ARCHITECT_SKILL}
            </pre>
          </div>

          <div>
            <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C] mb-2.5">
              База знаний ZION_KNOWLEDGE_BASE
            </h2>
            <pre className="rounded-xl border-2 border-[#B5D0CB] bg-[#FAFDFC] p-5 text-[1.125rem] leading-[1.7] text-[#132A27] whitespace-pre-wrap font-sans">
              {ZION_KNOWLEDGE_BASE}
            </pre>
          </div>

          <div className="pt-4 border-t-2 border-[#DCEAE7] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="extra-knowledge-input"
                className="font-display text-[1.25rem] font-bold text-[#0B1F1C]"
              >
                Дополнительные факты и акценты
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.md,application/pdf,text/markdown"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Загрузить файлы .pdf или .md"
                />

                <button
                  type="button"
                  disabled={isParsingFiles}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-w-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] disabled:opacity-60 text-white text-[1rem] font-bold leading-snug text-center whitespace-normal px-4 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
                >
                  {isParsingFiles ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      <span>Читаем файл...</span>
                    </>
                  ) : (
                    <>
                      <FilePlus className="w-5 h-5 shrink-0" />
                      <span>Добавить файл</span>
                    </>
                  )}
                </button>

                {extraKnowledge && (
                  <button
                    type="button"
                    onClick={() => onUpdateExtraKnowledge('')}
                    className="min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#B5D0CB] bg-[#FAFDFC] hover:bg-[#E6F4F1] text-[1rem] font-bold leading-snug text-center whitespace-normal text-[#0B1F1C] px-3.5 py-2.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Очистить</span>
                  </button>
                )}
              </div>
            </div>

            <p className="text-[1.0625rem] text-[#1E3532]">
              Загрузите файлы <strong className="font-bold text-[#0B1F1C]">.pdf</strong> или{' '}
              <strong className="font-bold text-[#0B1F1C]">.md</strong> (включая{' '}
              <code className="font-mono-nums text-[1rem] bg-[#EEF4F3] border border-[#B5D0CB] px-1.5 py-0.5 rounded font-semibold">
                SKILL.md
              </code>
              ) — извлечённый текст автоматически добавится к базе знаний при генерации постов.
            </p>

            {fileError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] p-4 text-[1.0625rem] font-semibold text-[#991B1B]"
              >
                <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                <span>{fileError}</span>
              </div>
            )}

            <textarea
              id="extra-knowledge-input"
              rows={5}
              value={extraKnowledge}
              onChange={(e) => onUpdateExtraKnowledge(e.target.value)}
              placeholder="Вставьте сюда дополнительные тезисы или детали вашего направления из Gem-бота..."
              className="w-full rounded-xl border-2 border-[#7CA69F] bg-white p-4 text-[1.1875rem] leading-[1.65] text-[#0B1F1C] placeholder:text-[#4F6864] focus:outline-none focus:border-[#0F766E] focus:ring-3 focus:ring-[#0F766E]/25"
            />

            {/* Список загруженных файлов .pdf и .md */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[1.1875rem] font-bold text-[#0B1F1C]">
                  Загруженные файлы базы знаний
                </h3>
                <span className="font-mono-nums text-[1.0625rem] font-bold text-[#0A5C55]">
                  {knowledgeFiles.length} шт.
                </span>
              </div>

              {knowledgeFiles.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-[#9BC5BE] bg-[#FAFDFC] p-5 text-[1.0625rem] text-[#1E3532]">
                  Файлы пока не добавлены. Нажмите «Добавить файл» выше, чтобы подключить материалы
                  в формате .pdf или .md.
                </div>
              ) : (
                <ul className="divide-y-2 divide-[#DCEAE7] rounded-xl border-2 border-[#B5D0CB] bg-[#FAFDFC]">
                  {knowledgeFiles.map((file) => {
                    const isExpanded = expandedFileId === file.id;
                    return (
                      <li key={file.id} className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-[#E6F4F1] border-2 border-[#9BC5BE] text-[#0A5C55] flex items-center justify-center shrink-0 mt-0.5">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display text-[1.1875rem] font-bold text-[#0B1F1C] break-all">
                                {file.name}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[1.0625rem] text-[#1E3532]">
                                <span className="font-bold text-[#0A5C55] uppercase">
                                  {file.fileType}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-nums font-semibold">
                                  {file.charCount.toLocaleString('ru-RU')} зн.
                                </span>
                                {typeof file.pageCount === 'number' && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono-nums">
                                      {file.pageCount} стр.
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedFileId(isExpanded ? null : file.id)
                              }
                              className="min-w-0 rounded-xl border-2 border-[#7CA69F] bg-white hover:bg-[#E6F4F1] px-3.5 py-2 text-[1rem] font-bold leading-snug text-center whitespace-normal text-[#0B1F1C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
                            >
                              {isExpanded ? 'Скрыть текст' : 'Показать текст'}
                            </button>

                            <button
                              type="button"
                              onClick={() => onRemoveKnowledgeFile(file.id)}
                              className="min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] px-3.5 py-2 text-[1rem] font-bold leading-snug text-center whitespace-normal text-[#991B1B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#DC2626]"
                            >
                              <Trash2 className="w-4 h-4 shrink-0" />
                              <span>Удалить</span>
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <pre className="mt-4 rounded-xl border-2 border-[#CFE0DD] bg-white p-4 text-[1.0625rem] leading-[1.65] text-[#132A27] whitespace-pre-wrap font-sans max-h-72 overflow-y-auto">
                            {file.extractedText}
                          </pre>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-w-0 space-y-6">
      {/* Крупный выбор социальной сети */}
      <section className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-7">
        <div className="max-w-3xl">
          <h1 className="font-display text-[1.625rem] font-bold text-[#0B1F1C] leading-snug text-balance">
            Выберите соцсеть для подготовки поста
          </h1>
          <p className="mt-2 text-[1.1875rem] text-[#1E3532] leading-[1.65]">
            Нажмите на нужную площадку — откроется диалог с ИИ-ассистентом, который подберёт
            объём, живой тон для взрослой аудитории и органичные ключевые фразы.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {SOCIAL_NETWORK_ORDER.map((id) => {
            const net = SOCIAL_NETWORKS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onOpenAssistant(id)}
                className="group min-w-0 w-full text-left rounded-2xl border-2 border-[#8FB5AF] bg-[#FAFDFC] hover:bg-[#E6F4F1] hover:border-[#0F766E] p-6 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0 group-hover:bg-[#0B5B54] transition-colors">
                    <SocialNetworkIcon id={id} className="w-6 h-6" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[1rem] font-bold text-[#0A5C55] whitespace-normal text-right leading-snug">
                    <span>Открыть диалог</span>
                    <ArrowUpRight className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>

                <h2 className="mt-4 font-display text-[1.4375rem] font-bold text-[#0B1F1C] leading-tight break-words">
                  {net.name}
                </h2>
                <p className="mt-2 text-[1.0625rem] text-[#1E3532] leading-[1.6]">
                  {net.audienceNote}
                </p>

                <div className="mt-4 pt-3.5 border-t-2 border-[#D9EAE7] flex flex-wrap items-center gap-2 text-[1rem] text-[#1E3532]">
                  <span className="font-mono-nums font-bold text-[#0B1F1C]">
                    {net.recommendedRange}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Живой стиль</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Отдельный блок: Статьи для форумов */}
      <section className="bg-gradient-to-br from-white to-[#F3F9F8] border-2 border-[#7CA69F] rounded-2xl p-7 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[#DCEAE7]">
          <div className="max-w-2xl min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0F766E] text-white font-bold text-[0.875rem] uppercase tracking-wide">
                <SocialNetworkIcon id="forum" className="w-4 h-4 shrink-0" />
                <span>Аналитический формат</span>
              </span>
              <span className="text-[0.95rem] font-semibold text-[#0A5C55]">
                Форумы, блоги и дискуссионные ветки
              </span>
            </div>
            <h2 className="font-display text-[1.625rem] font-bold text-[#0B1F1C] leading-tight">
              Статьи для форумов
            </h2>
            <p className="mt-2 text-[1.125rem] text-[#1E3532] leading-[1.65]">
              Развёрнутые авторские материалы с раскрытием философии, модулей безопасности и финансовой модели Алтын. Без спама и хайпа — спокойный, уважительный и аргументированный тон.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenAssistant('forum')}
            className="min-w-0 max-w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] text-white text-[1.0625rem] font-bold leading-snug text-center whitespace-normal break-words px-5 py-3.5 transition-colors cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
          >
            <SocialNetworkIcon id="forum" className="w-5 h-5 shrink-0" />
            <span>
              {draftsByNetwork.forum.editedText.trim()
                ? `Открыть редактор статьи (${draftsByNetwork.forum.editedText.length} зн.)`
                : 'Написать статью для форума'}
            </span>
          </button>
        </div>

        {/* Индикатор нормы объёма 3 500–7 000 знаков с пробелами */}
        <div className="mt-6 p-5 rounded-xl border-2 border-[#B5D0CB] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[1.0625rem] font-bold text-[#0B1F1C]">
                Рекомендуемый объём статьи:
              </span>
              <span className="font-mono-nums font-extrabold text-[#0A5C55] text-[1.0625rem] bg-[#E6F4F1] px-2.5 py-0.5 rounded-md border border-[#9BC5BE]">
                3 500–7 000 символов с пробелами
              </span>
            </div>

            <div className="flex items-center gap-2 text-[1rem]">
              <span className="text-[#1E3532]">Текущий черновик статьи:</span>
              <span className="font-mono-nums font-bold text-[#0B1F1C]">
                {draftsByNetwork.forum.editedText.length} зн.
              </span>
            </div>
          </div>

          {/* Шкала нормы */}
          <div className="h-3 w-full rounded-full bg-[#E3ECEA] overflow-hidden border border-[#CFE0DD]">
            <div
              className={`h-full transition-all duration-200 ${
                draftsByNetwork.forum.editedText.length === 0
                  ? 'bg-[#94A3B8]'
                  : draftsByNetwork.forum.editedText.length >= 3500 &&
                      draftsByNetwork.forum.editedText.length <= 7000
                    ? 'bg-[#0F766E]'
                    : draftsByNetwork.forum.editedText.length > 7000
                      ? 'bg-[#B45309]'
                      : 'bg-[#0D9488]'
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.round((draftsByNetwork.forum.editedText.length / 7000) * 100),
                )}%`,
              }}
            />
          </div>

          <p
            className={`mt-2.5 text-[1rem] font-bold ${
              draftsByNetwork.forum.editedText.length === 0
                ? 'text-[#1E3532]'
                : draftsByNetwork.forum.editedText.length >= 3500 &&
                    draftsByNetwork.forum.editedText.length <= 7000
                  ? 'text-[#0A5C55]'
                  : 'text-[#92400E]'
            }`}
          >
            {draftsByNetwork.forum.editedText.length === 0
              ? 'Черновик пока пуст. Запустите генератор или выберите тему ниже — ИИ подготовит глубокий материал на 3 500–7 000 знаков с логичными подзаголовками.'
              : draftsByNetwork.forum.editedText.length >= 3500 &&
                  draftsByNetwork.forum.editedText.length <= 7000
                ? '✓ Текст попадает в комфортный диапазон нормы (3 500–7 000 знаков) для развёрнутой публикации.'
                : draftsByNetwork.forum.editedText.length < 3500
                  ? `Короче нормы на ${3500 - draftsByNetwork.forum.editedText.length} знаков — можно добавить разбор механизмов или практический жизненный пример.`
                  : `Длиннее нормы на ${draftsByNetwork.forum.editedText.length - 7000} знаков — рекомендуется разбить статью на две логические части.`}
          </p>
        </div>

        {/* 4 смысловых ориентира структуры статьи */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl border border-[#B5D0CB] bg-white">
            <span className="text-[0.875rem] font-extrabold text-[#0A5C55] uppercase">
              1. Введение
            </span>
            <p className="font-bold text-[#0B1F1C] text-[1.0625rem] mt-1">
              Жизненная ситуация
            </p>
            <p className="text-[0.95rem] text-[#1E3532] mt-1 leading-[1.5]">
              Начало без рекламного пафоса, понятная бытовая проблема семьи или малого бизнеса.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[#B5D0CB] bg-white">
            <span className="text-[0.875rem] font-extrabold text-[#0A5C55] uppercase">
              2. Суть идеи
            </span>
            <p className="font-bold text-[#0B1F1C] text-[1.0625rem] mt-1">
              Решение ZION.CITY
            </p>
            <p className="text-[0.95rem] text-[#1E3532] mt-1 leading-[1.5]">
              Практическая выгода: защита данных, нулевые комиссии и честные связи без посредников.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[#B5D0CB] bg-white">
            <span className="text-[0.875rem] font-extrabold text-[#0A5C55] uppercase">
              3. Механика
            </span>
            <p className="font-bold text-[#0B1F1C] text-[1.0625rem] mt-1">
              Подзаголовки и списки
            </p>
            <p className="text-[0.95rem] text-[#1E3532] mt-1 leading-[1.5]">
              Структурированный разбор: Altyn Coin, Altyn Token, 8 модулей жизни и личные боты.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[#B5D0CB] bg-white">
            <span className="text-[0.875rem] font-extrabold text-[#0A5C55] uppercase">
              4. Дискуссия
            </span>
            <p className="font-bold text-[#0B1F1C] text-[1.0625rem] mt-1">
              Вопрос участникам
            </p>
            <p className="text-[0.95rem] text-[#1E3532] mt-1 leading-[1.5]">
              Честное авторское резюме и открытый вопрос, стимулирующий содержательные комментарии.
            </p>
          </div>
        </div>
      </section>

      {/* Подборка готовых тем под текущий фильтр */}
      <section className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-2 border-[#DCEAE7]">
          <div>
            <h2 className="font-display text-[1.375rem] font-bold text-[#0B1F1C]">
              Готовые темы · {activeFilterMeta?.label}
            </h2>
            <p className="mt-1 text-[1.125rem] text-[#1E3532]">
              Выберите тему, чтобы открыть ИИ-ассистента с готовой заготовкой.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#E6F1EF] border-2 border-[#9BC5BE] rounded-xl max-w-full"
            role="group"
            aria-label="Быстрая целевая соцсеть для тем"
          >
            {ALL_CONTENT_CHANNELS.map((id) => {
              const net = SOCIAL_NETWORKS[id];
              const active = quickNetwork === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setQuickNetwork(id)}
                  className={`min-w-0 px-3 py-1.5 rounded-lg text-[0.9375rem] font-bold leading-snug text-center whitespace-normal transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F766E] text-white shadow-xs'
                      : 'text-[#132A27] hover:bg-white'
                  }`}
                >
                  {net.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y-2 divide-[#DCEAE7]">
          {filteredTopics.map((item) => (
            <div
              key={item.id}
              className="py-5 first:pt-5 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[1.0625rem] text-[#1E3532] mb-1.5">
                  <span className="font-bold text-[#0A5C55]">{item.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.keywords.slice(0, 3).join(' · ')}</span>
                </div>
                <h3 className="font-display text-[1.25rem] font-bold text-[#0B1F1C] leading-snug">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[1.125rem] text-[#1E3532] leading-[1.65]">
                  {item.promptHint}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenAssistant(quickNetwork, item.title)}
                className="min-w-0 sm:shrink-0 self-start sm:self-center rounded-xl border-2 border-[#0F766E] bg-[#FAFDFC] hover:bg-[#0F766E] text-[#0A5C55] hover:text-white text-[1rem] font-bold leading-snug text-center whitespace-normal break-words px-4 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
              >
                {quickNetwork === 'forum'
                  ? 'Статья для форума'
                  : `Написать в ${SOCIAL_NETWORKS[quickNetwork].shortLabel}`}
              </button>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
