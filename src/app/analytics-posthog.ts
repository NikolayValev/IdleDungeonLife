import posthog from "posthog-js";
import { Capacitor } from "@capacitor/core";
import { LocalArrayAnalyticsSink } from "../core/analytics";

/**
 * PostHog wiring for the game.
 *
 * All four portfolio apps report into a single PostHog project (one key is set
 * as a shared Vercel variable), so `app` distinguishes this game from the rest
 * and `platform` splits web from the Capacitor builds within it.
 */
const APP_NAME = "idle-dungeon-life";
const DEFAULT_HOST = "https://us.i.posthog.com";

let enabled = false;

export function initAnalytics(): void {
  const key = import.meta.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return; // Unconfigured (local dev, CI) — run untracked.

  // Never report from automated browsers. The Playwright suite drives the real
  // game, and without this it would fill the project with synthetic sessions
  // that are indistinguishable from players.
  if (typeof navigator !== "undefined" && navigator.webdriver) return;

  posthog.init(key, {
    // Native builds run from capacitor://localhost, where the same-origin proxy
    // the Next apps use is not available, so this always talks to PostHog
    // directly. The host must be allowlisted for the native WebViews.
    api_host: import.meta.env.NEXT_PUBLIC_POSTHOG_HOST ?? DEFAULT_HOST,
    ui_host: "https://us.posthog.com",
    defaults: "2026-05-30",
    // There is no router and the URL never changes — a "screen" here is a
    // Phaser scene swap, reported explicitly as screen_viewed. Left on, the
    // history_change default would report exactly one pageview per session.
    capture_pageview: false,
    capture_pageleave: false,
    // Cookies are unreliable inside the Capacitor WebView. localStorage keeps
    // the distinct id stable across app restarts, which is what makes
    // returning-player retention meaningful rather than counting every launch
    // as a new person.
    persistence: "localStorage",
  });

  posthog.register({ app: APP_NAME, platform: Capacitor.getPlatform() });
  enabled = true;
}

export function isAnalyticsEnabled(): boolean {
  return enabled;
}

/**
 * App-level telemetry (session start, screen views, offline reconciliation).
 *
 * Deliberately bypasses `trackEvent` from core/analytics: that feeds the
 * in-memory timeline the reducer snapshots into each run summary, and mixing
 * UI events into it would pollute run history and the balance tooling.
 */
export function captureAppEvent(
  name: string,
  payload: Record<string, unknown> = {}
): void {
  if (!enabled) return;
  posthog.capture(name, payload);
}

/**
 * Forwards the game's own analytics events to PostHog.
 *
 * Extends LocalArrayAnalyticsSink rather than replacing it because the reducer
 * relies on `_sink instanceof LocalArrayAnalyticsSink` — `resetAnalyticsTimeline`
 * and `snapshotAnalyticsTimeline` silently no-op otherwise, which would empty
 * every run summary.
 */
export class PostHogAnalyticsSink extends LocalArrayAnalyticsSink {
  track(eventName: string, payload: Record<string, unknown>): void {
    super.track(eventName, payload);
    if (!enabled) return;
    posthog.capture(eventName, payload);
  }
}

export function createAnalyticsSink(): LocalArrayAnalyticsSink {
  return enabled ? new PostHogAnalyticsSink() : new LocalArrayAnalyticsSink();
}
