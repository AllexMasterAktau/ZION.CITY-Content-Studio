import crypto from 'node:crypto';
import type { DriveSyncFile } from '../../src/types.ts';

const DEFAULT_DRIVE_FOLDER_ID = '1Sgh8Q4wMSReSQ6eEkaox0KtGq5Y-Vgp5';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface ServiceAccountCredentials {
  clientEmail: string;
  privateKey: string;
}

export interface DriveDocumentContent {
  id: string;
  name: string;
  text: string;
}

export interface DriveFolderKnowledgeResult {
  configured: boolean;
  folderId: string;
  serviceAccountEmail?: string;
  files: DriveSyncFile[];
  documents: DriveDocumentContent[];
  combinedText: string;
  syncedAt: string | null;
  message?: string;
}

export class DriveApiError extends Error {
  statusCode: number;
  serviceAccountEmail?: string;
  activationUrl?: string;

  constructor(
    message: string,
    statusCode: number,
    serviceAccountEmail?: string,
    activationUrl?: string,
  ) {
    super(message);
    this.name = 'DriveApiError';
    this.statusCode = statusCode;
    this.serviceAccountEmail = serviceAccountEmail;
    this.activationUrl = activationUrl;
  }
}

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function resolveFolderId(): string {
  const raw = (process.env.GOOGLE_DRIVE_FOLDER_ID ?? DEFAULT_DRIVE_FOLDER_ID).trim();
  const folderUrlMatch = raw.match(/\/folders\/([a-zA-Z0-9_-]{10,128})/);
  const candidate = folderUrlMatch ? folderUrlMatch[1] : raw;

  if (/^[a-zA-Z0-9_-]{10,128}$/.test(candidate)) {
    return candidate;
  }
  return DEFAULT_DRIVE_FOLDER_ID;
}

function stripOuterQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function loadServiceAccountCredentials(): ServiceAccountCredentials | null {
  const rawEnv = (
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON ??
    process.env.GOOGLE_SERVICE_ACCOUNT_KEY ??
    ''
  ).trim();

  if (rawEnv) {
    const cleaned = stripOuterQuotes(rawEnv).trim();
    const candidates = [cleaned];
    if (!cleaned.startsWith('{')) {
      try {
        candidates.push(Buffer.from(cleaned, 'base64').toString('utf8'));
      } catch {
        // Ignore invalid base64
      }
    }

    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate) as {
          client_email?: string;
          private_key?: string;
        };
        if (parsed.client_email && parsed.private_key) {
          return {
            clientEmail: parsed.client_email.trim(),
            privateKey: parsed.private_key.replace(/\\n/g, '\n'),
          };
        }
      } catch {
        // Try next candidate
      }
    }
  }

  const clientEmail = (process.env.GOOGLE_CLIENT_EMAIL ?? '').trim();
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n').trim();
  if (clientEmail && privateKey) {
    return { clientEmail, privateKey };
  }

  return null;
}

async function getGoogleAccessToken(creds: ServiceAccountCredentials): Promise<string> {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: DRIVE_SCOPE,
      aud: TOKEN_URL,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const assertion = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const tokenRes = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(10000),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    let detail = errText.slice(0, 200);
    try {
      const parsed = JSON.parse(errText) as { error?: string; error_description?: string };
      detail = parsed.error_description || parsed.error || detail;
    } catch {
      // Keep raw detail
    }
    throw new DriveApiError(
      `Ошибка авторизации сервисного аккаунта Google (код ${tokenRes.status}): ${detail}`,
      tokenRes.status,
      creds.clientEmail,
    );
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new DriveApiError(
      'Google OAuth не вернул access_token для сервисного аккаунта.',
      500,
      creds.clientEmail,
    );
  }
  return tokenData.access_token;
}

function parseGoogleDriveApiError(
  status: number,
  rawBody: string,
  folderId: string,
  clientEmail: string,
): DriveApiError {
  let apiMessage = rawBody.slice(0, 240);
  let reason = '';
  let activationUrl: string | undefined;

  try {
    const parsed = JSON.parse(rawBody) as {
      error?: {
        code?: number;
        message?: string;
        errors?: { reason?: string; message?: string }[];
        details?: { metadata?: { activationUrl?: string } }[];
      };
    };
    apiMessage = parsed.error?.message || apiMessage;
    reason = parsed.error?.errors?.[0]?.reason || '';
    const metaUrl = parsed.error?.details?.find((d) => d.metadata?.activationUrl)?.metadata
      ?.activationUrl;
    if (metaUrl && /^https:\/\/console\.(developers|cloud)\.google\.com\//.test(metaUrl)) {
      activationUrl = metaUrl;
    } else {
      const urlMatch = apiMessage.match(
        /https:\/\/console\.(?:developers|cloud)\.google\.com\/[^\s"']+/i,
      );
      if (urlMatch) {
        activationUrl = urlMatch[0];
      }
    }
  } catch {
    // Keep fallback string
  }

  if (
    status === 403 &&
    (reason === 'accessNotConfigured' ||
      apiMessage.includes('has not been used in project') ||
      apiMessage.includes('it is disabled'))
  ) {
    return new DriveApiError(
      `Google Drive API (код 403): API Google Диска отключён в проекте Google Cloud сервисного аккаунта (${clientEmail}). Включите «Google Drive API» в консоли Google Cloud и повторите обновление.`,
      403,
      clientEmail,
      activationUrl,
    );
  }

  if (status === 404) {
    return new DriveApiError(
      `Google Drive API (код 404): Папка ${folderId} не найдена или к ней нет доступа у сервисного аккаунта ${clientEmail}. Откройте доступ к папке для этого email (роль «Читатель»).`,
      404,
      clientEmail,
    );
  }

  if (status === 403) {
    return new DriveApiError(
      `Google Drive API (код 403): Нет прав доступа к папке ${folderId} для ${clientEmail}. Проверьте, что папка расшарена на этот email (${apiMessage}).`,
      403,
      clientEmail,
      activationUrl,
    );
  }

  return new DriveApiError(
    `Ошибка Google Drive API (код ${status}): ${apiMessage}`,
    status,
    clientEmail,
    activationUrl,
  );
}

async function extractPdfTextInNode(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let pageText = '';
    for (const item of content.items) {
      if ('str' in item) {
        pageText += item.str;
        pageText += item.hasEOL ? '\n' : ' ';
      }
    }
    const cleanPage = pageText
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (cleanPage) pages.push(cleanPage);
  }

  return pages.join('\n\n').trim();
}

async function fetchDriveFileText(file: RawDriveFile, accessToken: string): Promise<string> {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const lowerName = file.name.toLowerCase();
  const signal = AbortSignal.timeout(8000);

  if (file.mimeType === 'application/vnd.google-apps.document') {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`;
    const res = await fetch(url, { headers, signal });
    if (!res.ok) return '';
    return (await res.text()).trim();
  }

  if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`;
    const res = await fetch(url, { headers, signal });
    if (!res.ok) return '';
    return (await res.text()).trim();
  }

  if (file.mimeType === 'application/vnd.google-apps.presentation') {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`;
    const res = await fetch(url, { headers, signal });
    if (!res.ok) return '';
    return (await res.text()).trim();
  }

  if (file.mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`;
    const res = await fetch(url, { headers, signal });
    if (!res.ok) return '';
    const buf = await res.arrayBuffer();
    return extractPdfTextInNode(buf);
  }

  if (
    file.mimeType.startsWith('text/') ||
    file.mimeType === 'application/json' ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.csv')
  ) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`;
    const res = await fetch(url, { headers, signal });
    if (!res.ok) return '';
    return (await res.text()).trim();
  }

  return '';
}

const DRIVE_CACHE_TTL_MS = 45_000;
let cachedDriveResult: { result: DriveFolderKnowledgeResult; expiresAt: number } | null = null;

export async function fetchDriveFolderKnowledge(options?: {
  forceRefresh?: boolean;
}): Promise<DriveFolderKnowledgeResult> {
  const folderId = resolveFolderId();
  const creds = loadServiceAccountCredentials();

  if (!creds) {
    return {
      configured: false,
      folderId,
      files: [],
      documents: [],
      combinedText: '',
      syncedAt: null,
      message:
        'Для автоматической загрузки документов из папки Google Диска добавьте JSON-ключ сервисного аккаунта в переменную окружения GOOGLE_SERVICE_ACCOUNT_JSON.',
    };
  }

  if (
    !options?.forceRefresh &&
    cachedDriveResult &&
    cachedDriveResult.result.folderId === folderId &&
    Date.now() < cachedDriveResult.expiresAt
  ) {
    return cachedDriveResult.result;
  }

  const accessToken = await getGoogleAccessToken(creds);
  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const listUrl =
    `https://www.googleapis.com/drive/v3/files?q=${query}` +
    `&fields=files(id,name,mimeType,modifiedTime)` +
    `&orderBy=modifiedTime%20desc&pageSize=20&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10000),
  });

  if (!listRes.ok) {
    const errBody = await listRes.text();
    throw parseGoogleDriveApiError(listRes.status, errBody, folderId, creds.clientEmail);
  }

  const listData = (await listRes.json()) as { files?: RawDriveFile[] };
  const rawFiles = (listData.files ?? []).filter(
    (f) => f.mimeType !== 'application/vnd.google-apps.folder',
  );

  const extractedResults = await Promise.all(
    rawFiles.map(async (file) => {
      try {
        const text = await fetchDriveFileText(file, accessToken);
        return { file, text };
      } catch {
        return { file, text: '' };
      }
    }),
  );

  const syncedFiles: DriveSyncFile[] = [];
  const documents: DriveDocumentContent[] = [];
  const textBlocks: string[] = [];

  for (const item of extractedResults) {
    syncedFiles.push({
      id: item.file.id,
      name: item.file.name,
      mimeType: item.file.mimeType,
      modifiedTime: item.file.modifiedTime ?? '',
      charCount: item.text.length,
    });

    if (item.text) {
      documents.push({
        id: item.file.id,
        name: item.file.name,
        text: item.text,
      });
      textBlocks.push(`--- Документ Google Диска: ${item.file.name} ---\n${item.text}`);
    }
  }

  const combinedText = textBlocks.join('\n\n').slice(0, 45000);

  const result: DriveFolderKnowledgeResult = {
    configured: true,
    folderId,
    serviceAccountEmail: creds.clientEmail,
    files: syncedFiles,
    documents,
    combinedText,
    syncedAt: new Date().toISOString(),
  };

  cachedDriveResult = {
    result,
    expiresAt: Date.now() + DRIVE_CACHE_TTL_MS,
  };

  return result;
}

const STOP_WORDS = new Set([
  'как',
  'что',
  'для',
  'или',
  'при',
  'без',
  'про',
  'это',
  'мой',
  'наш',
  'все',
  'где',
  'кто',
  'чем',
  'так',
  'уже',
  'если',
  'чтобы',
  'пост',
  'тема',
]);

function extractStems(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-zа-яё0-9\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  return Array.from(new Set(words.map((w) => (w.length > 5 ? w.slice(0, 5) : w))));
}

function splitIntoChunks(text: string, targetChunkSize = 750): string[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (para.length > targetChunkSize * 1.4) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      for (let i = 0; i < para.length; i += targetChunkSize) {
        chunks.push(para.slice(i, i + targetChunkSize).trim());
      }
      continue;
    }

    if (current && current.length + para.length + 2 > targetChunkSize) {
      chunks.push(current);
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export function selectRelevantDriveContext(
  documents: DriveDocumentContent[],
  queryText: string,
  maxTotalChars = 8500,
): { contextText: string; usedDocsCount: number } {
  if (documents.length === 0) {
    return { contextText: '', usedDocsCount: 0 };
  }

  const stems = extractStems(queryText);

  interface ScoredChunk {
    docId: string;
    docName: string;
    chunkIndex: number;
    text: string;
    score: number;
  }

  const allChunks: ScoredChunk[] = [];

  for (const doc of documents) {
    const titleLower = doc.name.toLowerCase();
    const titleMatches = stems.filter((s) => titleLower.includes(s)).length;
    const chunks = splitIntoChunks(doc.text, 750);

    chunks.forEach((chunkText, idx) => {
      const chunkLower = chunkText.toLowerCase();
      let score = titleMatches * 3;

      for (const stem of stems) {
        if (chunkLower.includes(stem)) {
          score += 2.5;
        }
      }

      if (idx === 0) {
        score += 1;
      }

      allChunks.push({
        docId: doc.id,
        docName: doc.name,
        chunkIndex: idx,
        text: chunkText,
        score,
      });
    });
  }

  allChunks.sort((a, b) => b.score - a.score || a.chunkIndex - b.chunkIndex);

  const selected: ScoredChunk[] = [];
  const perDocCounts = new Map<string, number>();
  let totalChars = 0;

  // First pass: ensure broad coverage across relevant documents (max 2 chunks per doc)
  for (const chunk of allChunks) {
    const docCount = perDocCounts.get(chunk.docId) ?? 0;
    if (docCount >= 2) continue;

    const entryCost = chunk.text.length + chunk.docName.length + 45;
    if (totalChars + entryCost > maxTotalChars) continue;

    selected.push(chunk);
    perDocCounts.set(chunk.docId, docCount + 1);
    totalChars += entryCost;

    if (totalChars >= maxTotalChars * 0.92) break;
  }

  // Second pass: fill remaining budget if space allows
  if (totalChars < maxTotalChars * 0.75) {
    for (const chunk of allChunks) {
      if (selected.includes(chunk)) continue;
      const entryCost = chunk.text.length + chunk.docName.length + 45;
      if (totalChars + entryCost > maxTotalChars) continue;

      selected.push(chunk);
      perDocCounts.set(chunk.docId, (perDocCounts.get(chunk.docId) ?? 0) + 1);
      totalChars += entryCost;
    }
  }

  const contextText = selected
    .map((c) => `[Из документа Google Диска «${c.docName}»]\n${c.text}`)
    .join('\n\n');

  return {
    contextText,
    usedDocsCount: perDocCounts.size,
  };
}
