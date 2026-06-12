import { createStorageAdapter, type StorageAdapter } from "@nas/storage";
import { prisma } from "@nas/database";
import { localStorageRoot } from "./env";

export async function getDefaultStorage() {
  const provider = await prisma.storageProvider.findFirst({
    where: { isDefault: true },
    orderBy: { createdAt: "asc" }
  });

  if (!provider) {
    return {
      provider: null,
      adapter: createStorageAdapter({ type: "LOCAL", config: { root: localStorageRoot() } })
    };
  }

  return {
    provider,
    adapter: createStorageAdapter({
      type: provider.type,
      config: provider.config as Record<string, unknown>
    })
  };
}

export async function getStorageForFile(file: { storageProviderId: string | null; storageProvider?: { type: string; config: unknown } | null }) {
  if (file.storageProvider) {
    return createStorageAdapter({
      type: file.storageProvider.type as StorageAdapter["type"],
      config: file.storageProvider.config as Record<string, unknown>
    });
  }

  if (file.storageProviderId) {
    const provider = await prisma.storageProvider.findUnique({ where: { id: file.storageProviderId } });
    if (provider) {
      return createStorageAdapter({
        type: provider.type,
        config: provider.config as Record<string, unknown>
      });
    }
  }

  const { adapter } = await getDefaultStorage();
  return adapter;
}
