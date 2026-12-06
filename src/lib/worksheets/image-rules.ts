/** Which sheets offer "Download as image". Kept apart from image.ts so pages don't load the generators. */
export type ImageSource = { source: string; pageCount: number; generationParams: unknown };

/** Only one-page sheets made by our templates (uploads and multi-page workbooks stay PDF only). */
export const canDownloadImage = (w: ImageSource) => w.source === "TEMPLATE" && w.pageCount === 1 && w.generationParams != null;
