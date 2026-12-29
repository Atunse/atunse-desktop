# Runbook

## Generate updater signing key

```powershell
npx tauri signer generate -w "$HOME\.tauri\atunse.key"
```

Saves `~/.tauri/atunse.key` (private) and `~/.tauri/atunse.key.pub` (public).

Set in GitHub Actions secrets (`.env` has the same names):

- `TAURI_SIGNING_PRIVATE_KEY` — contents of `~/.tauri/atunse.key`
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — the password entered

The public key is needed in `src-tauri/tauri.conf.json` under `plugins.updater.pubkey` only if the updater plugin is configured (it is not yet).

git add .
git commit -m "..."
git push -u origin main
git tag desktop-v0.1.0
git push origin desktop-v0.1.0