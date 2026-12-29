/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DESKTOP_ENV?: "local" | "staging" | "production";
  readonly VITE_GATEWAY_OVERRIDE_URL?: string;
}
