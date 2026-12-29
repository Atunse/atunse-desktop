# atunse-desktop

## Local native development

Install the prerequisites before starting Tauri:

- Node.js and pnpm
- Rust stable
- On Windows, Visual Studio Build Tools with the **Desktop development with C++** workload, MSVC x64/x86 build tools, and a Windows SDK. Run `pnpm tauri dev` from **Developer PowerShell for VS 2022** so Cargo can find `link.exe`; verify with `where.exe link.exe`.

Run the app in its native window with:

```powershell
pnpm install
pnpm tauri dev
```

By default, the development build uses the local Gateway (`http://127.0.0.1:8081`) and web app (`http://localhost:4173`). The Advanced URL overrides are available in local and staging builds, but hidden in production builds.

The local Gateway's `CORS_ALLOWED_ORIGINS` must include the Windows Tauri origin `http://tauri.localhost` for pairing requests from the installed or development desktop window.

Select staging explicitly when starting a development build: in `src/config.ts` the bootstrap URL already points at the local gateway in dev mode, so no env override is needed for development. For a one-off build against staging, set `VITE_GATEWAY_OVERRIDE_URL` in the environment before running `pnpm tauri build`.

Supported build profiles are `local` (default in `pnpm tauri dev`) and `production` (tag-triggered GitHub Actions build). The active profile's gateway and app URLs are fetched at runtime from `GET /v1/desktop/config` on the gateway - no build-time env vars are needed. Tag-triggered GitHub Actions builds produce the production binary.

The `desktop-v*` CI workflow attaches platform bundles as artifacts and then creates the release records in Atunse Platform via the Admin API. Atunse Web reads published versions from the Platform catalog API (`GET /v1/apps/<slug>/releases`). The downloads page is `https://kasuvia.com/downloads/desktop` and is derived from the site config, not an env var.