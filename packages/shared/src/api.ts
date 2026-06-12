export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
};

export type ApiResponse<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: ApiError;
    };

export const apiCodes = {
  badRequest: "BAD_REQUEST",
  unauthorized: "UNAUTHORIZED",
  forbidden: "FORBIDDEN",
  notFound: "NOT_FOUND",
  conflict: "CONFLICT",
  quotaExceeded: "QUOTA_EXCEEDED",
  uploadIncomplete: "UPLOAD_INCOMPLETE",
  storageUnavailable: "STORAGE_UNAVAILABLE",
  internalError: "INTERNAL_ERROR"
} as const;
