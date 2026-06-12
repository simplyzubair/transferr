export const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024;
export const DEFAULT_CHUNK_BYTES = 8 * 1024 * 1024;
export const TRANSFER_EXPIRY_OPTIONS = ["never", "7d", "30d", "90d", "custom"] as const;

export const previewableExtensions = [
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "pdf",
  "svg",
  "mp4",
  "docx",
  "psd",
  "ai",
  "eps",
  "cdr",
  "dwg",
  "dxf"
] as const;

export type TransferExpiryPreset = (typeof TRANSFER_EXPIRY_OPTIONS)[number];
