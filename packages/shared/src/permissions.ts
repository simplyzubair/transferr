export const permissions = {
  viewFiles: "files:view",
  uploadFiles: "files:upload",
  downloadFiles: "files:download",
  deleteFiles: "files:delete",
  shareFiles: "files:share",
  createTransferLinks: "transfers:create",
  manageUsers: "admin:users",
  manageWorkspaces: "admin:workspaces",
  manageQuotas: "admin:quotas",
  manageStorageSettings: "admin:storage",
  viewAuditLogs: "admin:audit"
} as const;

export type PermissionKey = (typeof permissions)[keyof typeof permissions];

export const permissionCatalog: Array<{ key: PermissionKey; label: string; description: string }> = [
  { key: permissions.viewFiles, label: "View files", description: "Open file lists, folders, and previews." },
  { key: permissions.uploadFiles, label: "Upload files", description: "Create upload sessions and add files." },
  { key: permissions.downloadFiles, label: "Download files", description: "Download originals and transfer ZIPs." },
  { key: permissions.deleteFiles, label: "Delete files", description: "Remove files and folders." },
  { key: permissions.shareFiles, label: "Share files", description: "Invite collaborators and share folders." },
  { key: permissions.createTransferLinks, label: "Create transfer links", description: "Create Sinosend-style links." },
  { key: permissions.manageUsers, label: "Manage users", description: "Invite, disable, and update users." },
  { key: permissions.manageWorkspaces, label: "Manage workspaces", description: "Create and administer client portals." },
  { key: permissions.manageQuotas, label: "Manage quotas", description: "Set storage limits for users and workspaces." },
  { key: permissions.manageStorageSettings, label: "Manage storage", description: "Configure NAS and storage providers." },
  { key: permissions.viewAuditLogs, label: "View audit logs", description: "Review security and access events." }
];
