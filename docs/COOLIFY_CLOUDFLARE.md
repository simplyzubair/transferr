# Public deployment with Coolify and Cloudflare Tunnel

Recommended public setup for a Synology DS723+:

1. Install Docker/Container Manager on Synology.
2. Install Coolify on the NAS.
3. Push this repository to GitHub: `simplyzubair/transferr`.
4. In Coolify, create a new Docker Compose resource from the GitHub repository.
5. Set the app domain, for example `https://transferr.yourdomain.com`.
6. Set `NEXT_PUBLIC_APP_URL` and `APP_URL` to that same public URL.
7. Set `TRANSFERR_DATA_PATH=/volume1/transferr`.
8. Keep Postgres and Redis private inside the Compose stack.
9. Create a Cloudflare Tunnel route from the public hostname to Coolify's local app/proxy.

Cloudflare's Tunnel setup publishes a public hostname to a local service without opening inbound ports on the NAS. Coolify supports Docker Compose deployments from Git repositories and environment variables, so a Git push can trigger a fresh deployment.

## Synology folder layout

Create:

```text
/volume1/transferr/files
/volume1/transferr/tmp
```

The Compose file mounts `/volume1/transferr` into the app and worker as `/data`, so the local storage adapter writes originals to `/data/files`, which is the NAS folder above.

## Public access links

Use Admin -> Public NAS access:

1. Create an access name.
2. Set a phrase/password with at least 8 characters.
3. Choose Upload, Download, or both.
4. Send the generated `/access/...` link and phrase to the client.

The client opens transferr from anywhere in the world. They do not receive Synology, SFTP, SMB, or WebDAV credentials. Uploads and downloads flow through transferr, and transferr reads/writes the NAS-mounted folder.

## Do not expose these publicly

- Synology DSM
- SMB
- WebDAV
- SFTP
- Postgres
- Redis

Expose only the transferr web app through Cloudflare Tunnel.
