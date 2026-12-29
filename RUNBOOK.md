# Runbook

## Updater signing key

```powershell
npx tauri signer generate -w "$HOME\.tauri\atunse.key"
```

Saves private key to `~/.tauri/atunse.key` and public key to `~/.tauri/atunse.key.pub`.

GitHub Actions secrets:
- `TAURI_SIGNING_PRIVATE_KEY` — contents of `~/.tauri/atunse.key`
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — password entered (blank if empty)

Public key goes in `src-tauri/tauri.conf.json` → `plugins.updater.pubkey` when updater is enabled.

## Release

```powershell
git tag desktop-v0.1.0
git push origin -f desktop-v0.1.0
```
