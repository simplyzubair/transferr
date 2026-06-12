export function appBaseUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
}

export function uploadTempRoot() {
  return process.env.UPLOAD_TMP_ROOT ?? "./storage/tmp";
}

export function localStorageRoot() {
  return process.env.STORAGE_LOCAL_ROOT ?? "./storage/files";
}

export function redisConnection() {
  return {
    host: process.env.REDIS_HOST ?? "localhost",
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null
  };
}
