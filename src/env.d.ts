/// <reference types="vite/client" />

// Deliberately NEXT_PUBLIC_-prefixed, not VITE_: these are set once as shared
// Vercel variables across every project, and the other apps in the rollout are
// Next apps, which only inline that prefix. vite.config.mjs widens envPrefix so
// this app reads the same shared values. See NIK-101.
interface ImportMetaEnv {
  readonly NEXT_PUBLIC_POSTHOG_KEY?: string;
  readonly NEXT_PUBLIC_POSTHOG_HOST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
