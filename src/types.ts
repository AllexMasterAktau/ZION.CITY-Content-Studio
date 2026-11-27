export type ContactChannel = 'telegram' | 'whatsapp';

export type FontScale = 'smaller' | 'normal' | 'larger';

export interface UserSession {
  channel: ContactChannel;
  contact: string;
  normalizedContact: string;
  isAdmin: boolean;
  savedAt: string;
}

export type SocialNetworkId = 'telegram' | 'vk' | 'instagram' | 'ok';

export type AudienceCategory = 'all' | 'family' | 'business' | 'community';

export type PostFocusId = 'life_story' | 'family_benefit' | 'gentle_invite' | 'faq_answer';

export interface SocialNetworkConfig {
  id: SocialNetworkId;
  name: string;
  shortLabel: string;
  minChars: number;
  maxChars: number;
  recommendedRange: string;
  audienceNote: string;
  structureRule: string;
}

export interface TopicPreset {
  id: string;
  category: Exclude<AudienceCategory, 'all'>;
  categoryLabel: string;
  title: string;
  promptHint: string;
  keywords: string[];
}

export interface GeneratedPostResult {
  postText: string;
  keywords: string[];
  hookSummary: string;
  charCount: number;
  driveDocsUsed?: number;
}

export interface SavedPost {
  id: string;
  networkId: SocialNetworkId;
  networkName: string;
  topic: string;
  postText: string;
  keywords: string[];
  createdAt: string;
}

export interface NetworkPostDraft {
  topic: string;
  focus: PostFocusId;
  result: GeneratedPostResult | null;
  editedText: string;
  savedThisDraft: boolean;
}

export interface KnowledgeFile {
  id: string;
  name: string;
  fileType: 'pdf' | 'md';
  sizeBytes: number;
  charCount: number;
  pageCount?: number;
  extractedText: string;
  addedAt: string;
}

export interface DriveSyncFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  charCount: number;
}

export interface DriveSyncState {
  status: 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error';
  configured: boolean;
  folderId: string;
  serviceAccountEmail?: string;
  statusCode?: number;
  activationUrl?: string;
  files: DriveSyncFile[];
  syncedAt: string | null;
  message?: string;
}

export type WorkspaceSection = 'studio' | 'saved' | 'knowledge';
