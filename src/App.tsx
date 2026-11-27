import { useCallback, useEffect, useState } from 'react';
import { AssistantModal } from './components/AssistantModal';
import { CenterWorkspace } from './components/CenterWorkspace';
import { LeftSidebar } from './components/LeftSidebar';
import { LoginGate } from './components/LoginGate';
import { RightPanel } from './components/RightPanel';
import { TopBar } from './components/TopBar';
import { ALL_CONTENT_CHANNELS, SOCIAL_NETWORKS } from './constants/knowledgeBase';
import type {
  AudienceCategory,
  DriveSyncState,
  FontScale,
  KnowledgeFile,
  NetworkPostDraft,
  PostFocusId,
  SavedPost,
  SocialNetworkId,
  UserSession,
  WorkspaceSection,
} from './types';

const STORAGE_KEYS = {
  SESSION: 'zion_studio_user_session',
  SAVED_POSTS: 'zion_studio_saved_posts',
  EXTRA_KNOWLEDGE: 'zion_studio_extra_knowledge',
  KNOWLEDGE_FILES: 'zion_studio_knowledge_files',
  FONT_SCALE: 'zion_studio_font_scale',
  NETWORK_DRAFTS: 'zion_studio_network_drafts',
};

const DEFAULT_FOCUS_BY_NETWORK: Record<SocialNetworkId, PostFocusId> = {
  telegram: 'life_story',
  vk: 'family_benefit',
  instagram: 'gentle_invite',
  ok: 'faq_answer',
  forum: 'life_story',
};

function createEmptyNetworkDrafts(): Record<SocialNetworkId, NetworkPostDraft> {
  return {
    telegram: {
      topic: '',
      focus: DEFAULT_FOCUS_BY_NETWORK.telegram,
      result: null,
      editedText: '',
      savedThisDraft: false,
    },
    vk: {
      topic: '',
      focus: DEFAULT_FOCUS_BY_NETWORK.vk,
      result: null,
      editedText: '',
      savedThisDraft: false,
    },
    instagram: {
      topic: '',
      focus: DEFAULT_FOCUS_BY_NETWORK.instagram,
      result: null,
      editedText: '',
      savedThisDraft: false,
    },
    ok: {
      topic: '',
      focus: DEFAULT_FOCUS_BY_NETWORK.ok,
      result: null,
      editedText: '',
      savedThisDraft: false,
    },
    forum: {
      topic: '',
      focus: DEFAULT_FOCUS_BY_NETWORK.forum,
      result: null,
      editedText: '',
      savedThisDraft: false,
    },
  };
}

function loadNetworkDrafts(): Record<SocialNetworkId, NetworkPostDraft> {
  const defaults = createEmptyNetworkDrafts();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.NETWORK_DRAFTS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<SocialNetworkId, Partial<NetworkPostDraft>>>;
    for (const id of ALL_CONTENT_CHANNELS) {
      const entry = parsed?.[id];
      if (entry && typeof entry === 'object') {
        defaults[id] = {
          topic: typeof entry.topic === 'string' ? entry.topic : '',
          focus:
            entry.focus === 'life_story' ||
            entry.focus === 'family_benefit' ||
            entry.focus === 'gentle_invite' ||
            entry.focus === 'faq_answer'
              ? entry.focus
              : DEFAULT_FOCUS_BY_NETWORK[id],
          result: entry.result ?? null,
          editedText: typeof entry.editedText === 'string' ? entry.editedText : '',
          savedThisDraft: Boolean(entry.savedThisDraft),
        };
      }
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function loadJsonFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getRootPxForStep(step: number): string {
  const clamped = Math.max(-3, Math.min(3, Math.round(step)));
  // Base 16px at step 0, each step is ~2px (-3: 10px, -2: 12px, -1: 14px, 0: 16px, +1: 18px, +2: 20px, +3: 22px)
  const basePx = 16 + clamped * 2;
  return `${basePx}px`;
}

function loadFontScale(): FontScale {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.FONT_SCALE);
    if (raw !== null && !isNaN(Number(raw))) {
      const num = Number(raw);
      if (num >= -3 && num <= 3) return num;
    }
    return 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => {
    const loaded = loadJsonFromStorage<UserSession | null>(STORAGE_KEYS.SESSION, null);
    if (loaded && typeof loaded === 'object') {
      const contactLower = (loaded.normalizedContact || loaded.contact || '').toLowerCase();
      const isAdmin =
        Boolean(loaded.isAdmin) ||
        contactLower.includes('allmasters13') ||
        contactLower.includes('allexmaster');
      return {
        ...loaded,
        isAdmin,
      };
    }
    return null;
  });
  const [savedPosts, setSavedPosts] = useState<SavedPost[]>(() =>
    loadJsonFromStorage<SavedPost[]>(STORAGE_KEYS.SAVED_POSTS, []),
  );
  const [extraKnowledge, setExtraKnowledge] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.EXTRA_KNOWLEDGE) ?? '';
    } catch {
      return '';
    }
  });
  const [knowledgeFiles, setKnowledgeFiles] = useState<KnowledgeFile[]>(() =>
    loadJsonFromStorage<KnowledgeFile[]>(STORAGE_KEYS.KNOWLEDGE_FILES, []),
  );
  const [draftsByNetwork, setDraftsByNetwork] =
    useState<Record<SocialNetworkId, NetworkPostDraft>>(loadNetworkDrafts);
  const [fontScale, setFontScale] = useState<FontScale>(loadFontScale);

  const [activeSection, setActiveSection] = useState<WorkspaceSection>('studio');
  const [activeCategory, setActiveCategory] = useState<AudienceCategory>('all');
  const [driveState, setDriveState] = useState<DriveSyncState>({
    status: 'idle',
    configured: false,
    folderId: '1Sgh8Q4wMSReSQ6eEkaox0KtGq5Y-Vgp5',
    files: [],
    syncedAt: null,
  });
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    networkId: SocialNetworkId;
  }>({
    isOpen: false,
    networkId: 'telegram',
  });

  const syncDriveKnowledge = useCallback(async () => {
    setDriveState((prev) => ({
      ...prev,
      status: 'loading',
      message: undefined,
      statusCode: undefined,
      activationUrl: undefined,
    }));
    try {
      const response = await fetch('/api/drive-sync', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      const rawText = await response.text();
      let data: {
        ok?: boolean;
        configured?: boolean;
        folderId?: string;
        serviceAccountEmail?: string;
        statusCode?: number;
        activationUrl?: string;
        files?: DriveSyncState['files'];
        syncedAt?: string | null;
        message?: string;
        error?: string;
      } = {};

      try {
        data = JSON.parse(rawText);
      } catch {
        setDriveState((prev) => ({
          ...prev,
          status: 'error',
          statusCode: response.status,
          message: `Сервер вернул неожиданный ответ (HTTP ${response.status}). Проверьте работу маршрута /api/drive-sync.`,
        }));
        return;
      }

      if (!response.ok || data.ok === false || data.error) {
        setDriveState((prev) => ({
          ...prev,
          status: 'error',
          configured: Boolean(data.configured),
          folderId: data.folderId ?? prev.folderId,
          serviceAccountEmail: data.serviceAccountEmail,
          statusCode: data.statusCode ?? response.status,
          activationUrl: data.activationUrl,
          message:
            data.error ??
            `Ошибка при обращении к Google Drive API (HTTP ${data.statusCode ?? response.status}).`,
        }));
        return;
      }

      setDriveState({
        status: data.configured ? 'ready' : 'unconfigured',
        configured: Boolean(data.configured),
        folderId: data.folderId ?? '1Sgh8Q4wMSReSQ6eEkaox0KtGq5Y-Vgp5',
        serviceAccountEmail: data.serviceAccountEmail,
        files: Array.isArray(data.files) ? data.files : [],
        syncedAt: data.syncedAt ?? null,
        message: data.message,
      });
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : 'сетевая ошибка';
      setDriveState((prev) => ({
        ...prev,
        status: 'error',
        message: `Сбой запроса к /api/drive-sync (${detail}). Попробуйте нажать «Обновить с Диска».`,
      }));
    }
  }, []);

  useEffect(() => {
    if (session) {
      void syncDriveKnowledge();
    }
  }, [session, syncDriveKnowledge]);

  useEffect(() => {
    document.documentElement.style.fontSize = getRootPxForStep(fontScale);
    try {
      window.localStorage.setItem(STORAGE_KEYS.FONT_SCALE, String(fontScale));
    } catch {
      // Ignore storage quota errors
    }
  }, [fontScale]);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [session]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.SAVED_POSTS, JSON.stringify(savedPosts));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPosts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.EXTRA_KNOWLEDGE, extraKnowledge);
    } catch {
      // Ignore storage quota errors
    }
  }, [extraKnowledge]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.KNOWLEDGE_FILES, JSON.stringify(knowledgeFiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [knowledgeFiles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.NETWORK_DRAFTS, JSON.stringify(draftsByNetwork));
    } catch {
      // Ignore storage quota errors
    }
  }, [draftsByNetwork]);

  if (!session) {
    return (
      <LoginGate
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        onComplete={(newSession) => setSession(newSession)}
      />
    );
  }

  const handleOpenAssistant = (networkId: SocialNetworkId, presetTopic = '') => {
    const cleanTopic = presetTopic.trim();
    if (cleanTopic) {
      setDraftsByNetwork((prev) => ({
        ...prev,
        [networkId]: {
          ...prev[networkId],
          topic: cleanTopic,
        },
      }));
    }
    setModalState({
      isOpen: true,
      networkId,
    });
  };

  const handleUpdateDraft = (
    networkId: SocialNetworkId,
    updater: (prev: NetworkPostDraft) => NetworkPostDraft,
  ) => {
    setDraftsByNetwork((prev) => ({
      ...prev,
      [networkId]: updater(prev[networkId]),
    }));
  };

  const handleSavePost = (payload: {
    networkId: SocialNetworkId;
    topic: string;
    postText: string;
    keywords: string[];
  }) => {
    const newItem: SavedPost = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      networkId: payload.networkId,
      networkName: SOCIAL_NETWORKS[payload.networkId].name,
      topic: payload.topic,
      postText: payload.postText,
      keywords: payload.keywords,
      createdAt: new Date().toISOString(),
    };
    setSavedPosts((prev) => [newItem, ...prev]);
  };

  const handleDeleteSavedPost = (id: string) => {
    setSavedPosts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddKnowledgeFiles = (newFiles: KnowledgeFile[]) => {
    setKnowledgeFiles((prev) => [...newFiles, ...prev]);
  };

  const handleRemoveKnowledgeFile = (id: string) => {
    setKnowledgeFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const uploadedFilesText = knowledgeFiles
    .map((file) => `--- Материал из файла: ${file.name} ---\n${file.extractedText}`)
    .join('\n\n');

  const handleSwitchAccount = () => {
    setSession(null);
    setActiveSection('studio');
  };

  return (
    <div className="min-h-screen bg-[#F2F6F5] text-[#0B1F1C] flex flex-col">
      <TopBar
        session={session}
        activeSection={activeSection}
        fontScale={fontScale}
        onSelectSection={setActiveSection}
        onChangeFontScale={setFontScale}
        onOpenNewPost={() => handleOpenAssistant('telegram')}
      />

      <div className="flex-1 w-full max-w-[1600px] mx-auto px-6 py-7">
        <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)_340px] items-start gap-6">
          <LeftSidebar
            session={session}
            activeSection={activeSection}
            savedCount={savedPosts.length}
            onSelectSection={setActiveSection}
            onSwitchAccount={handleSwitchAccount}
          />

          <CenterWorkspace
            activeSection={activeSection}
            activeCategory={activeCategory}
            savedPosts={savedPosts}
            extraKnowledge={extraKnowledge}
            knowledgeFiles={knowledgeFiles}
            driveState={driveState}
            draftsByNetwork={draftsByNetwork}
            onRefreshDrive={() => void syncDriveKnowledge()}
            onUpdateExtraKnowledge={setExtraKnowledge}
            onAddKnowledgeFiles={handleAddKnowledgeFiles}
            onRemoveKnowledgeFile={handleRemoveKnowledgeFile}
            onOpenAssistant={handleOpenAssistant}
            onDeleteSavedPost={handleDeleteSavedPost}
            onSelectSection={setActiveSection}
          />

          <RightPanel
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            onLaunchTopic={handleOpenAssistant}
          />
        </div>
      </div>

      <AssistantModal
        isOpen={modalState.isOpen}
        initialNetwork={modalState.networkId}
        draftsByNetwork={draftsByNetwork}
        activeCategory={activeCategory}
        userContact={session.normalizedContact}
        extraKnowledge={extraKnowledge}
        uploadedFilesText={uploadedFilesText}
        knowledgeFilesCount={knowledgeFiles.length}
        driveState={driveState}
        onUpdateDraft={handleUpdateDraft}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSavePost={handleSavePost}
      />

      <footer className="mt-auto py-5 px-6 border-t-2 border-[#DCEAE7] bg-[#FAFDFC] text-center">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-center gap-2 text-[0.95rem] text-[#1E3532]">
          <span>ZION.CITY Content Studio</span>
          <span aria-hidden="true">·</span>
          <a
            href="https://t.me/AllexMaster"
            target="_blank"
            rel="noopener noreferrer"
            title="Связаться с разработчиком в Telegram"
            className="font-bold text-[#0F766E] hover:text-[#0B5B54] underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-xs"
          >
            Разработчик: Allex Master® 2026
          </a>
        </div>
      </footer>
    </div>
  );
}
