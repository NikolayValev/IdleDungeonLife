// Analytics is loaded dynamically and deliberately: a static import pulls
// posthog-js (~90 kB gzipped) into the entry chunk, delaying first paint on a
// mobile-first game. Loading it here keeps the entry tiny while still
// guaranteeing ordering — GameController picks its analytics sink in its
// constructor, so PostHog must be initialised before bootstrap runs.
void (async () => {
  const { initAnalytics, captureAppEvent } = await import("./app/analytics-posthog");
  initAnalytics();
  captureAppEvent("session_started");

  const { bootstrap } = await import("./app/bootstrap");
  bootstrap();
})();
