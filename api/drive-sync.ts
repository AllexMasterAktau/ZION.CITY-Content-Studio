import { DriveApiError, fetchDriveFolderKnowledge } from './_lib/googleDrive.ts';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end?: () => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end?.();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Метод не поддерживается. Используйте GET.' });
    return;
  }

  try {
    const result = await fetchDriveFolderKnowledge({ forceRefresh: true });
    res.status(200).json({
      ok: true,
      configured: result.configured,
      folderId: result.folderId,
      serviceAccountEmail: result.serviceAccountEmail,
      files: result.files,
      syncedAt: result.syncedAt,
      message: result.message,
    });
  } catch (err: unknown) {
    const folderId = (process.env.GOOGLE_DRIVE_FOLDER_ID ?? '1Sgh8Q4wMSReSQ6eEkaox0KtGq5Y-Vgp5').trim();
    if (err instanceof DriveApiError) {
      res.status(200).json({
        ok: false,
        configured: true,
        folderId,
        serviceAccountEmail: err.serviceAccountEmail,
        statusCode: err.statusCode,
        activationUrl: err.activationUrl,
        files: [],
        syncedAt: null,
        error: err.message,
      });
      return;
    }

    const message =
      err instanceof Error ? err.message : 'Неизвестная ошибка при обращении к Google Drive API.';
    res.status(200).json({
      ok: false,
      configured: true,
      folderId,
      statusCode: 500,
      files: [],
      syncedAt: null,
      error: `Ошибка синхронизации с Google Диском: ${message}`,
    });
  }
}
