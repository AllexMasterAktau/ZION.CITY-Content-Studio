import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import {
  ALL_CONTENT_CHANNELS,
  POST_FOCUS_OPTIONS,
  READY_TOPICS,
  SOCIAL_NETWORKS,
} from '../constants/knowledgeBase';
import type {
  AudienceCategory,
  DriveSyncState,
  GeneratedPostResult,
  NetworkPostDraft,
  PostFocusId,
  SocialNetworkId,
} from '../types';
import { SocialNetworkIcon } from './SocialIcons';

interface AssistantModalProps {
  isOpen: boolean;
  initialNetwork: SocialNetworkId;
  draftsByNetwork: Record<SocialNetworkId, NetworkPostDraft>;
  activeCategory: AudienceCategory;
  userContact: string;
  extraKnowledge: string;
  uploadedFilesText: string;
  knowledgeFilesCount: number;
  driveState: DriveSyncState;
  onUpdateDraft: (
    networkId: SocialNetworkId,
    updater: (prev: NetworkPostDraft) => NetworkPostDraft,
  ) => void;
  onClose: () => void;
  onSavePost: (payload: {
    networkId: SocialNetworkId;
    topic: string;
    postText: string;
    keywords: string[];
  }) => void;
}

function createNetworkMap<T>(initialValue: T): Record<SocialNetworkId, T> {
  return {
    telegram: initialValue,
    vk: initialValue,
    instagram: initialValue,
    ok: initialValue,
    forum: initialValue,
  };
}

export function AssistantModal({
  isOpen,
  initialNetwork,
  draftsByNetwork,
  activeCategory,
  userContact,
  extraKnowledge,
  uploadedFilesText,
  knowledgeFilesCount,
  driveState,
  onUpdateDraft,
  onClose,
  onSavePost,
}: AssistantModalProps) {
  const [networkId, setNetworkId] = useState<SocialNetworkId>(initialNetwork);
  const [loadingByNetwork, setLoadingByNetwork] = useState<Record<SocialNetworkId, boolean>>(() =>
    createNetworkMap(false),
  );
  const [retryNoticeByNetwork, setRetryNoticeByNetwork] = useState<
    Record<SocialNetworkId, string | null>
  >(() => createNetworkMap(null));
  const [errorByNetwork, setErrorByNetwork] = useState<Record<SocialNetworkId, string | null>>(
    () => createNetworkMap(null),
  );
  const [copiedByNetwork, setCopiedByNetwork] = useState<Record<SocialNetworkId, boolean>>(() =>
    createNetworkMap(false),
  );
  const [showAllTopics, setShowAllTopics] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNetworkId(initialNetwork);
      setErrorByNetwork((prev) => ({ ...prev, [initialNetwork]: null }));
      setRetryNoticeByNetwork((prev) => ({ ...prev, [initialNetwork]: null }));
      setCopiedByNetwork((prev) => ({ ...prev, [initialNetwork]: false }));
    }
  }, [isOpen, initialNetwork]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const network = SOCIAL_NETWORKS[networkId];
  const isForum = networkId === 'forum';
  const activeDraft = draftsByNetwork[networkId];
  const topic = activeDraft.topic;
  const focus = activeDraft.focus;
  const result = activeDraft.result;
  const editedText = activeDraft.editedText;
  const savedThisDraft = activeDraft.savedThisDraft;
  const isLoading = loadingByNetwork[networkId];
  const retryNotice = retryNoticeByNetwork[networkId];
  const error = errorByNetwork[networkId];
  const copied = copiedByNetwork[networkId];

  const visibleTopics =
    showAllTopics || activeCategory === 'all'
      ? READY_TOPICS
      : READY_TOPICS.filter((t) => t.category === activeCategory);

  const charCount = editedText.length;
  const isBelowMin = charCount > 0 && charCount < network.minChars;
  const isAboveMax = charCount > network.maxChars;
  const isWithinNorm = charCount >= network.minChars && charCount <= network.maxChars;

  const progressRatio = Math.min(100, Math.round((charCount / network.maxChars) * 100));

  const normStatusText =
    charCount === 0
      ? `Норма для ${network.name}: ${network.minChars}–${network.maxChars} знаков`
      : isWithinNorm
        ? 'В пределах нормы для площадки'
        : isBelowMin
          ? `Короче нормы на ${network.minChars - charCount} зн. — можно добавить пример`
          : `Длиннее нормы на ${charCount - network.maxChars} зн. — лучше чуть сократить`;

  const toHumanRussianError = (rawMessage: string, status?: number): string => {
    const upper = rawMessage.toUpperCase();
    if (
      status === 503 ||
      upper.includes('503') ||
      upper.includes('UNAVAILABLE') ||
      upper.includes('HIGH DEMAND') ||
      upper.includes('OVERLOADED')
    ) {
      return 'Сервер ИИ временно перегружен. Все резервные каналы заняты — подождите 10–15 секунд и попробуйте снова.';
    }
    if (status === 429 || upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
      return 'Превышен минутный лимит запросов к ИИ-сервису. Подождите 10–15 секунд и повторите попытку.';
    }
    if (rawMessage.trim().startsWith('{') || rawMessage.includes('"error"')) {
      return 'Сервер ИИ временно перегружен и не смог завершить запрос. Повторите попытку через несколько секунд.';
    }
    return rawMessage || 'Не удалось сгенерировать пост. Попробуйте повторить запрос.';
  };

  const handleGenerate = async (overrideTopic?: string) => {
    const targetNetwork = networkId;
    const targetDraft = draftsByNetwork[targetNetwork];
    const activeTopic = (overrideTopic ?? targetDraft.topic).trim();
    const activeFocus = targetDraft.focus;

    if (activeTopic.length < 3) {
      setErrorByNetwork((prev) => ({
        ...prev,
        [targetNetwork]: 'Выберите готовый вопрос из списка или введите свою тему (от 3 знаков).',
      }));
      return;
    }

    setLoadingByNetwork((prev) => ({ ...prev, [targetNetwork]: true }));
    setErrorByNetwork((prev) => ({ ...prev, [targetNetwork]: null }));
    setRetryNoticeByNetwork((prev) => ({ ...prev, [targetNetwork]: null }));
    setCopiedByNetwork((prev) => ({ ...prev, [targetNetwork]: false }));
    onUpdateDraft(targetNetwork, (prev) => ({ ...prev, savedThisDraft: false }));

    const requestBody = JSON.stringify({
      socialNetwork: targetNetwork,
      topic: activeTopic,
      focus: activeFocus,
      userContact,
      extraKnowledge,
      uploadedFilesText,
    });

    try {
      for (let clientAttempt = 0; clientAttempt < 2; clientAttempt++) {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });

        const rawText = await response.text();
        let payload: Partial<GeneratedPostResult> & { error?: string; retryable?: boolean } = {};
        try {
          payload = JSON.parse(rawText);
        } catch {
          payload = { error: rawText };
        }

        if (response.ok && payload.postText) {
          const nextResult: GeneratedPostResult = {
            postText: payload.postText,
            keywords: Array.isArray(payload.keywords) ? payload.keywords : [],
            hookSummary: payload.hookSummary ?? '',
            charCount: payload.postText.length,
            driveDocsUsed: typeof payload.driveDocsUsed === 'number' ? payload.driveDocsUsed : 0,
          };

          onUpdateDraft(targetNetwork, (prev) => ({
            ...prev,
            topic: activeTopic,
            result: nextResult,
            editedText: nextResult.postText,
            savedThisDraft: false,
          }));
          setRetryNoticeByNetwork((prev) => ({ ...prev, [targetNetwork]: null }));
          return;
        }

        const isRetryable =
          clientAttempt === 0 &&
          (response.status === 503 ||
            response.status === 429 ||
            response.status === 504 ||
            payload.retryable === true);

        if (isRetryable) {
          setRetryNoticeByNetwork((prev) => ({
            ...prev,
            [targetNetwork]: 'Сервер ИИ временно перегружен, пробуем резервный канал...',
          }));
          await new Promise((resolve) => setTimeout(resolve, 1400));
          continue;
        }

        throw new Error(
          toHumanRussianError(
            payload.error || 'Не удалось получить ответ от сервера генерации.',
            response.status,
          ),
        );
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Произошла ошибка при генерации.';
      setErrorByNetwork((prev) => ({
        ...prev,
        [targetNetwork]: toHumanRussianError(message),
      }));
    } finally {
      setRetryNoticeByNetwork((prev) => ({ ...prev, [targetNetwork]: null }));
      setLoadingByNetwork((prev) => ({ ...prev, [targetNetwork]: false }));
    }
  };

  const handleCopy = async () => {
    const targetNetwork = networkId;
    const textToCopy = draftsByNetwork[targetNetwork].editedText;
    if (!textToCopy.trim()) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedByNetwork((prev) => ({ ...prev, [targetNetwork]: true }));
      window.setTimeout(() => {
        setCopiedByNetwork((prev) => ({ ...prev, [targetNetwork]: false }));
      }, 2000);
    } catch {
      setErrorByNetwork((prev) => ({
        ...prev,
        [targetNetwork]: 'Не удалось скопировать автоматически — выделите текст вручную.',
      }));
    }
  };

  const handleSave = () => {
    const targetNetwork = networkId;
    const draft = draftsByNetwork[targetNetwork];
    if (!draft.editedText.trim() || draft.savedThisDraft) return;
    const fallbackTitle =
      targetNetwork === 'forum' ? 'Статья для форума ZION.CITY' : 'Пост для сообщества ZION.CITY';
    onSavePost({
      networkId: targetNetwork,
      topic: draft.topic.trim() || fallbackTitle,
      postText: draft.editedText.trim(),
      keywords: draft.result?.keywords ?? [],
    });
    onUpdateDraft(targetNetwork, (prev) => ({ ...prev, savedThisDraft: true }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#0B1F1C]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[1300px] max-h-[92vh] flex flex-col bg-white border-2 border-[#7CA69F] rounded-2xl shadow-2xl overflow-hidden">
        {/* Шапка диалога */}
        <div className="px-7 py-4 border-b-2 border-[#CFE0DD] flex items-center justify-between gap-4 bg-[#FAFDFC]">
          <div className="min-w-0">
            <h2
              id="assistant-modal-title"
              className="font-display text-[1.5rem] font-bold text-[#0B1F1C] truncate"
            >
              {isForum
                ? 'ИИ-ассистент ZION.CITY · Статья для форума'
                : `ИИ-ассистент ZION.CITY · ${network.name}`}
            </h2>
            <p className="text-[1.0625rem] text-[#1E3532] mt-0.5 truncate">
              Норма объёма: {network.minChars}–{network.maxChars} знаков · {network.audienceNote}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="min-w-[2.75rem] min-h-[2.75rem] p-2 rounded-xl border-2 border-[#B5D0CB] flex items-center justify-center text-[#0B1F1C] hover:bg-[#E6F4F1] hover:border-[#0F766E] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Двухколоночная рабочая область диалога для ПК */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_1.12fr] divide-y-2 lg:divide-y-0 lg:divide-x-2 divide-[#CFE0DD]">
          {/* Левая колонка: выбор соцсети, готовые вопросы и своя тема */}
          <div className="overflow-y-auto px-5 sm:px-7 py-6 space-y-5 min-w-0">
            <div>
              <span className="block text-[1.0625rem] font-bold text-[#0B1F1C] mb-2.5">
                Площадка публикации
              </span>
              <div className="flex flex-wrap gap-2.5">
                {ALL_CONTENT_CHANNELS.map((id) => {
                  const item = SOCIAL_NETWORKS[id];
                  const active = id === networkId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setNetworkId(id)}
                      className={`min-w-0 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-3.5 py-2 text-[0.9375rem] font-bold leading-snug text-center whitespace-normal break-words transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] ${
                        active
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-[#B5D0CB] bg-white text-[#0B1F1C] hover:bg-[#E6F4F1]'
                      }`}
                    >
                      <SocialNetworkIcon id={id} className="w-4 h-4 shrink-0" />
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-[1.0625rem] font-bold text-[#0B1F1C]">
                  Готовые жизненные темы и вопросы
                </span>
                {activeCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setShowAllTopics((prev) => !prev)}
                    className="min-w-0 px-2 py-1 rounded-lg text-[0.95rem] font-bold text-[#0A5C55] underline whitespace-normal text-right cursor-pointer"
                  >
                    {showAllTopics ? 'Только по фильтру' : 'Показать все'}
                  </button>
                )}
              </div>

              <div className="max-h-56 overflow-y-auto pr-1 space-y-2">
                {visibleTopics.map((preset) => {
                  const isSelected = topic.trim() === preset.title;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onUpdateDraft(networkId, (prev) => ({
                          ...prev,
                          topic: preset.title,
                        }));
                        setErrorByNetwork((prev) => ({ ...prev, [networkId]: null }));
                      }}
                      className={`w-full min-w-0 text-left rounded-xl border-2 px-4 py-3 whitespace-normal break-words transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] ${
                        isSelected
                          ? 'border-[#0F766E] bg-[#E6F4F1]'
                          : 'border-[#B5D0CB] bg-[#FAFDFC] hover:border-[#0F766E] hover:bg-[#F0F8F6]'
                      }`}
                    >
                      <div className="text-[0.9375rem] font-bold text-[#0A5C55]">
                        {preset.categoryLabel}
                      </div>
                      <div className="text-[1.0625rem] font-semibold text-[#0B1F1C] leading-[1.5] mt-0.5">
                        {preset.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-topic-input"
                className="block text-[1.0625rem] font-bold text-[#0B1F1C] mb-2"
              >
                Своя тема или вопрос
              </label>
              <textarea
                id="custom-topic-input"
                rows={3}
                value={topic}
                onChange={(e) => {
                  const nextTopic = e.target.value;
                  onUpdateDraft(networkId, (prev) => ({ ...prev, topic: nextTopic }));
                  if (error) {
                    setErrorByNetwork((prev) => ({ ...prev, [networkId]: null }));
                  }
                }}
                placeholder={
                  isForum
                    ? 'Например: Как децентрализованные экосистемы вроде ZION.CITY защищают персональные данные и развивают малый бизнес'
                    : 'Например: Почему после 40 лет так важно иметь круг надёжных людей рядом'
                }
                className="w-full rounded-xl border-2 border-[#7CA69F] bg-white px-4 py-3 text-[1.1875rem] leading-[1.6] text-[#0B1F1C] placeholder:text-[#4F6864] focus:outline-none focus:border-[#0F766E] focus:ring-3 focus:ring-[#0F766E]/25 resize-none"
              />
            </div>

            <div>
              <span className="block text-[1.0625rem] font-bold text-[#0B1F1C] mb-2">
                Акцент подачи
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {POST_FOCUS_OPTIONS.map((opt) => {
                  const active = focus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateDraft(networkId, (prev) => ({ ...prev, focus: opt.id }))
                      }
                      className={`min-w-0 text-left rounded-xl border-2 px-3.5 py-2.5 text-[0.95rem] leading-snug whitespace-normal break-words transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] ${
                        active
                          ? 'border-[#0F766E] bg-[#E6F4F1] text-[#0B1F1C] font-bold'
                          : 'border-[#B5D0CB] bg-white text-[#1E3532] font-medium hover:bg-[#F2F8F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {retryNotice && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border-2 border-[#0F766E] bg-[#E6F4F1] p-3.5 text-[1.0625rem] font-semibold text-[#0B1F1C]"
              >
                <Loader2 className="w-5 h-5 animate-spin text-[#0A5C55] shrink-0" />
                <span>{retryNotice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] p-3.5 text-[1.0625rem] font-semibold text-[#991B1B]"
              >
                <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleGenerate()}
                className="min-w-0 max-w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] disabled:opacity-60 text-white text-[1.0625rem] font-bold leading-snug text-center whitespace-normal break-words py-3.5 px-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                    <span>{isForum ? 'Пишем статью...' : 'Пишем текст...'}</span>
                  </>
                ) : result ? (
                  <>
                    <RefreshCw className="w-5 h-5 shrink-0" />
                    <span>Другой вариант</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 shrink-0" />
                    <span>{isForum ? 'Сгенерировать статью' : 'Сгенерировать пост'}</span>
                  </>
                )}
              </button>

              <div className="text-[1rem] font-semibold text-[#0A5C55]">
                <span>Навык zion-city-architect</span>
                {driveState.configured && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>
                      Google Диск:{' '}
                      {result?.driveDocsUsed ?? driveState.files.length} док.
                    </span>
                  </>
                )}
                {knowledgeFilesCount > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>Файлов: {knowledgeFilesCount}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Правая колонка: готовый пост крупным шрифтом 20–22px, норма и кнопка Скопировать */}
          <div className="overflow-y-auto px-7 py-6 flex flex-col bg-[#F7FBFA]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
              <label
                htmlFor="generated-post-editor"
                className="font-display text-[1.375rem] font-bold text-[#0B1F1C]"
              >
                {isForum ? 'Готовая статья для форума' : `Готовый пост для ${network.name}`}
              </label>

              <div className="flex items-center gap-2 text-[1.125rem]">
                <span className="font-mono-nums font-bold text-[#0B1F1C]">
                  {charCount} знаков
                </span>
                <span className="text-[#1E3532]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-nums font-semibold text-[#1E3532]">
                  норма {network.minChars}–{network.maxChars}
                </span>
              </div>
            </div>

            {/* Полоса проверки нормы знаков */}
            <div className="mb-4">
              <div className="h-2.5 w-full rounded-full bg-[#DCEAE7] overflow-hidden border border-[#B5D0CB]">
                <div
                  className={`h-full transition-all duration-200 ${
                    charCount === 0
                      ? 'bg-[#94A3B8]'
                      : isWithinNorm
                        ? 'bg-[#0F766E]'
                        : isAboveMax
                          ? 'bg-[#B45309]'
                          : 'bg-[#0D9488]'
                  }`}
                  style={{ width: `${progressRatio}%` }}
                />
              </div>
              <p
                className={`mt-2 text-[1.0625rem] font-bold ${
                  charCount === 0
                    ? 'text-[#1E3532]'
                    : isWithinNorm
                      ? 'text-[#0A5C55]'
                      : 'text-[#92400E]'
                }`}
              >
                {normStatusText}
              </p>
            </div>

            {isLoading ? (
              <div className="flex-1 min-h-[300px] rounded-xl border-2 border-[#B5D0CB] bg-white p-6 space-y-3.5 animate-pulse">
                <div className="h-5 bg-[#CFE0DD] rounded w-3/4" />
                <div className="h-5 bg-[#E3ECEA] rounded w-full" />
                <div className="h-5 bg-[#E3ECEA] rounded w-11/12" />
                <div className="h-5 bg-[#E3ECEA] rounded w-5/6" />
                <div className="h-5 bg-[#E3ECEA] rounded w-full" />
                <div className="h-5 bg-[#CFE0DD] rounded w-2/3" />
              </div>
            ) : editedText ? (
              <>
                <textarea
                  id="generated-post-editor"
                  value={editedText}
                  onChange={(e) => {
                    const nextText = e.target.value;
                    onUpdateDraft(networkId, (prev) => ({
                      ...prev,
                      editedText: nextText,
                      savedThisDraft: false,
                    }));
                  }}
                  className="flex-1 min-h-[300px] w-full rounded-xl border-2 border-[#7CA69F] bg-white p-5 text-[1.3125rem] leading-[1.7] text-[#0B1F1C] focus:outline-none focus:border-[#0F766E] focus:ring-3 focus:ring-[#0F766E]/25 resize-none"
                />

                {result && (result.hookSummary || result.keywords.length > 0) && (
                  <div className="mt-4 pt-3.5 border-t-2 border-[#DCEAE7] text-[1.0625rem] leading-[1.6] text-[#1E3532] space-y-1.5">
                    {result.hookSummary && (
                      <p>
                        <span className="font-bold text-[#0B1F1C]">Почему зацепит читателей: </span>
                        {result.hookSummary}
                      </p>
                    )}
                    {result.keywords.length > 0 && (
                      <p>
                        <span className="font-bold text-[#0B1F1C]">Поисковые ключи: </span>
                        {result.keywords.join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-5 pt-4 border-t-2 border-[#DCEAE7] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="min-w-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] text-white text-[1.0625rem] font-bold leading-snug text-center whitespace-normal break-words py-3 px-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
                    >
                      {copied ? (
                        <>
                          <Check className="w-5 h-5 shrink-0" />
                          <span>Скопировано</span>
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
                      onClick={handleSave}
                      disabled={savedThisDraft}
                      className="min-w-0 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#7CA69F] bg-white hover:bg-[#E6F4F1] disabled:bg-[#E6F4F1] disabled:border-[#0F766E] text-[#0B1F1C] text-[1.0625rem] font-bold leading-snug text-center whitespace-normal break-words py-3 px-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
                    >
                      {savedThisDraft ? (
                        <>
                          <BookmarkCheck className="w-5 h-5 text-[#0A5C55] shrink-0" />
                          <span className="text-[#0A5C55]">Сохранено</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-5 h-5 shrink-0" />
                          <span>Сохранить</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="min-w-0 text-[1.0625rem] font-bold text-[#1E3532] hover:text-[#0B1F1C] py-2 px-3 rounded-lg whitespace-normal cursor-pointer"
                  >
                    Закрыть
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 min-h-[300px] rounded-xl border-2 border-dashed border-[#8FB5AF] bg-white p-7 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-xl bg-[#E6F4F1] text-[#0A5C55] flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6" />
                </div>
                <p className="font-display text-[1.25rem] font-bold text-[#0B1F1C]">
                  {isForum
                    ? 'Здесь появится готовая статья для форума'
                    : `Здесь появится готовый пост для ${network.name}`}
                </p>
                <p className="mt-2 text-[1.125rem] leading-[1.65] text-[#1E3532] max-w-md">
                  {isForum
                    ? 'Выберите готовую тему слева или введите свой вопрос и нажмите «Сгенерировать статью». Текст выведется со счётчиком знаков (норма 3 500–7 000 зн.) и разметкой разделов.'
                    : 'Выберите готовый вопрос слева или введите свою тему и нажмите «Сгенерировать пост». Текст выведется со счётчиком знаков и проверкой нормы.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
