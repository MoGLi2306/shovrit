/**
 * Reads text from a screenshot on the phone itself. The image is never uploaded:
 * only the OCR engine and its Hebrew/English language data are downloaded (once, then cached).
 */
export async function recognizeImage(file: File, onProgress?: (fraction: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(['heb', 'eng'], undefined, {
    logger: (m) => {
      if (m.status === 'recognizing text') onProgress?.(m.progress);
    },
  });
  try {
    const { data } = await worker.recognize(file);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
