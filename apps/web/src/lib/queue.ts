import { Queue } from "bullmq";
import { redisConnection } from "./env";

const globalForQueues = globalThis as unknown as {
  previewQueue?: Queue;
  notificationQueue?: Queue;
};

function getPreviewQueue() {
  globalForQueues.previewQueue ??= new Queue("preview-generation", {
    connection: redisConnection()
  });
  return globalForQueues.previewQueue;
}

function getNotificationQueue() {
  globalForQueues.notificationQueue ??= new Queue("notifications", {
    connection: redisConnection()
  });
  return globalForQueues.notificationQueue;
}

export async function enqueuePreview(fileId: string) {
  await getPreviewQueue().add(
    "generate-preview",
    { fileId },
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 500,
      removeOnFail: 1000
    }
  );
}

export async function enqueueNotification(name: string, data: Record<string, unknown>) {
  await getNotificationQueue().add(name, data, {
    attempts: 3,
    backoff: { type: "exponential", delay: 3000 },
    removeOnComplete: 500,
    removeOnFail: 1000
  });
}
