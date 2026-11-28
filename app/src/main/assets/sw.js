/**
 * FIDDY Offline-First Service Worker
 * Pre-caches all core static assets, Study Hub, Streak Widget, Reminders, and js/indianFoods.js.
 */
const CACHE_NAME = 'fiddy-local-v10';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './js/indianFoods.js',
  './js/localParser.js',
  './js/mathEngine.js',
  './js/state.js',
  './js/components/MacroRing.js',
  './js/components/StudyRing.js',
  './js/components/StudyHub.js',
  './js/components/StreakWidget.js',
  './js/components/ReminderEngine.js',
  './js/components/OnboardingWizard.js',
  './js/components/RecipeLab.js',
  './js/components/MealLogger.js',
  './js/components/PRVault.js',
  './js/components/ActivityTracker.js',
  './js/components/ConsistencyHeatmap.js',
  './js/components/AnalyticsDashboard.js',
  './js/components/CommandPalette.js',
  './js/components/ShareCardModal.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
