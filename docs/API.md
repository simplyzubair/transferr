# REST API

All JSON endpoints return:

```json
{
  "success": true,
  "data": {}
}
```

or:

```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Readable message"
  }
}
```

## Auth

- `POST /api/auth/login`: email/password login
- `POST /api/auth/logout`: clear session
- `GET /api/auth/me`: current user
- `GET /api/auth/google`: start Google OAuth when configured
- `GET /api/auth/google/callback`: OAuth callback

## Uploads And Files

- `POST /api/upload-sessions`: create chunked upload session
- `PUT /api/upload-sessions/:uploadId/chunks/:index`: upload one chunk
- `POST /api/upload-sessions/:uploadId/complete`: assemble chunks and store file
- `GET /api/files`: list accessible files
- `GET /api/files/:fileId/download`: authenticated file download

## Transfers And Public Links

- `GET /api/transfers`: list owned/admin transfers
- `POST /api/transfers`: create transfer and share link
- `GET /api/share-links/:token`: public transfer metadata
- `GET /api/share-links/:token/download`: public download, ZIP when multiple files

Password links accept `?password=...` or `x-link-password`. OTP links are schema-ready and validate `?otp=...` or `x-link-otp` after an OTP sending endpoint is added.

## Workspaces, Search, Notifications

- `GET /api/workspaces`
- `POST /api/workspaces`
- `GET /api/search`
- `GET /api/notifications`
- `PATCH /api/notifications`

## Admin

- `GET /api/admin/users`
- `POST /api/admin/users`
- `GET /api/admin/storage`
- `POST /api/admin/storage`
