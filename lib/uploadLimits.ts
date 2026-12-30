export const MAX_UPLOAD_SIZE_MB = 25;
export const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

/**
 * Human-readable file size used for both upload UI and the stored `fileSize`
 * metadata field. Keeps values compact ("24.3 MB", "512 KB") so they stay well
 * within the 20-character database/schema limit.
 */
export function formatUploadSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb >= 10 ? Math.round(kb) : Number(kb.toFixed(1))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${Number(mb.toFixed(1))} MB`;
  return `${Number(mb.toFixed(2))} MB`;
}
