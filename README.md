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

Select staging explicitly when starting a development build:

```powershell
$env:VITE_DESKTOP_ENV = "staging"
pnpm tauri dev
```

Supported build profiles are `local`, `staging`, and `production`. Set `VITE_DESKTOP_GATEWAY_URL` or `VITE_DESKTOP_APP_URL` to override a profile's defaults for a build. Tag-triggered GitHub Actions builds use the production profile.

The `desktop-v*` GitHub release workflow attaches the platform bundles to the matching GitHub Release. Atunse Web reads published versions and installers from `ATUNSE_DESKTOP_RELEASES_API_URL`; the agent's desktop access card reads its download-page destination from `ATUNSE_DESKTOP_DOWNLOAD_PAGE_URL`.