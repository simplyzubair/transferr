import { z } from "zod";
import { DEFAULT_CHUNK_BYTES, MAX_UPLOAD_BYTES } from "./constants";

export const emailSchema = z.string().trim().email().toLowerCase();

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128)
});

export const createUploadSessionSchema = z.object({
  fileName: z.string().min(1).max(512),
  contentType: z.string().max(255).optional().default("application/octet-stream"),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  checksum: z.string().max(128).optional(),
  workspaceId: z.string().optional(),
  folderId: z.string().optional(),
  destinationType: z.enum(["general", "person", "workspace", "shared-folder"]).default("general"),
  destinationId: z.string().optional(),
  chunkSize: z.number().int().positive().max(DEFAULT_CHUNK_BYTES * 4).default(DEFAULT_CHUNK_BYTES),
  duplicateBehavior: z.enum(["replace", "keep-both", "new-version"]).default("keep-both")
});

export const createTransferSchema = z.object({
  title: z.string().min(1).max(200),
  message: z.string().max(2000).optional(),
  fileIds: z.array(z.string()).min(1),
  recipients: z.array(emailSchema).optional().default([]),
  deliveryMode: z.enum(["DIRECT", "PREVIEW"]).default("PREVIEW"),
  expiresAt: z.string().datetime().nullable().optional(),
  security: z.enum(["PUBLIC", "PASSWORD", "EMAIL_OTP"]).default("PUBLIC"),
  password: z.string().min(8).max(128).optional()
});

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(160),
  clientName: z.string().max(160).optional(),
  quotaBytes: z.number().int().positive().optional()
});

export const searchSchema = z.object({
  q: z.string().max(200).optional(),
  type: z.string().max(80).optional(),
  workspaceId: z.string().optional(),
  uploaderId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  minSize: z.coerce.number().int().nonnegative().optional(),
  maxSize: z.coerce.number().int().nonnegative().optional(),
  tags: z.array(z.string()).optional()
});

export const createUserSchema = z.object({
  email: emailSchema,
  name: z.string().min(1).max(160).optional(),
  password: z.string().min(8).max(128),
  roleSlug: z.enum(["admin", "team-member", "client"]).default("team-member"),
  quotaBytes: z.number().int().positive().optional()
});

export const storageProviderSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["LOCAL", "SFTP"]),
  isDefault: z.boolean().default(true),
  config: z.record(z.string(), z.unknown())
});

export const publicAccessGrantSchema = z.object({
  name: z.string().min(1).max(160),
  passphrase: z.string().min(8).max(160),
  allowUpload: z.boolean().default(true),
  allowDownload: z.boolean().default(true),
  workspaceId: z.string().optional(),
  folderId: z.string().optional(),
  maxUploadBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional(),
  expiresAt: z.string().datetime().nullable().optional()
});

export const publicAccessVerifySchema = z.object({
  passphrase: z.string().min(1).max(160)
});
