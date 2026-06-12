# NAS Storage Notes

NAS Transfer Hub uses a storage adapter so public users never receive direct NAS URLs.

## Adapter Contract

The storage package exposes:

- `putFile`
- `getFileStream`
- `deleteFile`
- `moveFile`
- `copyFile`
- `listFiles`
- `createFolder`
- `generateInternalPath`

## Recommended Synology Setup

1. Create a dedicated Synology user such as `nas-transfer`.
2. Grant access only to the app storage folder, for example `/volume1/nas-transfer-hub`.
3. Enable SFTP on the NAS or through a private network path.
4. Keep the NAS behind VPN/private networking where possible.
5. Configure SFTP credentials as secrets or through the admin storage provider form.

## Preview Storage

Original files stay untouched. Preview assets are stored under `previews/:fileId/` in the same configured storage provider. Unsupported formats are marked safely and remain downloadable.
