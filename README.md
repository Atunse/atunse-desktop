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

`pnpm tauri dev` opens the Windows native Tauri window; port `1420` is only
Vite's internal frontend server. Pairing requests go to the Gateway on port
`8081`. The native HTTP plugin is required for these requests from the Tauri
WebView. Rebuild and reinstall an existing desktop package after changing the
native plugin or its capability configuration.

To build an installable native package for a local Gateway, use the local
profile. This still opens the native Windows app; it does not open a browser
page at `localhost:1420`:

```powershell
$env:VITE_DESKTOP_ENV = "local"
pnpm tauri build
```

The local Gateway's `CORS_ALLOWED_ORIGINS` must include the Windows Tauri origin `http://tauri.localhost` for pairing requests from the installed or development desktop window.

The build profile controls which Gateway is used for the config bootstrap.
`pnpm tauri dev` defaults to local; production bundles default to production.
For a staging bundle, set the profile before building:

```powershell
$env:VITE_DESKTOP_ENV = "staging"
pnpm tauri build
```

For a one-off custom Gateway, set `VITE_GATEWAY_OVERRIDE_URL` before building.

Supported build profiles are `local` (default in `pnpm tauri dev`), `staging` (manual build), and `production` (tag-triggered GitHub Actions build). The active profile's gateway and app URLs are fetched at runtime from `GET /v1/desktop/config` on that gateway, falling back to the selected profile's defaults.

The `desktop-v*` CI workflow attaches platform bundles as artifacts and then creates the release records in Atunse Platform via the Admin API. Atunse Web reads published versions from the Platform catalog API (`GET /v1/apps/<slug>/releases`). The downloads page is `https://kasuvia.com/downloads/desktop` and is derived from the site config, not an env var.