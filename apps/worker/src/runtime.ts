export function localStorageRoot() {
  return process.env.STORAGE_LOCAL_ROOT ?? "./storage/files";
}
