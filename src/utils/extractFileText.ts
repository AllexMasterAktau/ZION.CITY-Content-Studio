import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedFileContent {
  fileType: 'pdf' | 'md';
  text: string;
  pageCount?: number;
}

export async function extractFileText(file: File): Promise<ExtractedFileContent> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.md')) {
    const raw = await file.text();
    const cleaned = raw.replace(/\r\n/g, '\n').trim();
    if (!cleaned) {
      throw new Error(`Файл «${file.name}» пуст.`);
    }
    return {
      fileType: 'md',
      text: cleaned,
    };
  }

  if (lowerName.endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    const pagesText: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();

      let pageText = '';
      for (const item of textContent.items) {
        if ('str' in item) {
          pageText += item.str;
          pageText += item.hasEOL ? '\n' : ' ';
        }
      }

      const normalizedPage = pageText
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      if (normalizedPage) {
        pagesText.push(normalizedPage);
      }
    }

    const fullText = pagesText.join('\n\n').trim();
    if (!fullText) {
      throw new Error(
        `В PDF-файле «${file.name}» не найден текстовый слой (возможно, это скан). Загрузите текстовый PDF или файл .md.`,
      );
    }

    return {
      fileType: 'pdf',
      text: fullText,
      pageCount: pdf.numPages,
    };
  }

  throw new Error(
    `Формат файла «${file.name}» не поддерживается. Выберите файл .pdf или .md (включая SKILL.md).`,
  );
}
