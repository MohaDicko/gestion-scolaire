/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig, RuntimeCaching } from "serwist";
import { Serwist, BackgroundSyncPlugin, NetworkOnly, NetworkFirst, ExpirationPlugin } from "serwist";

// This declares the value of `injectionPoint` to TypeScript.
// `injectionPoint` is the string that points to the precache manifest.
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Configuration du Background Sync pour les données saisies hors-ligne au CFP-PAS de Gao
const bgSyncPlugin = new BackgroundSyncPlugin('cfppas-offline-queue', {
  maxRetentionTime: 24 * 60, // 24 heures pour réessayer
});

const customCaching: RuntimeCaching[] = [
  // Cache résilient pour les emplois du temps et configurations du CFP-PAS en cas de coupure Internet à Gao
  {
    matcher: ({ request, url }) =>
      request.method === 'GET' &&
      (url.pathname.startsWith('/api/timetable') ||
       url.pathname.startsWith('/api/school/config') ||
       url.pathname.startsWith('/api/school/info')),
    handler: new NetworkFirst({
      cacheName: 'cfppas-academic-offline-cache',
      plugins: [
        new ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 7 * 24 * 60 * 60, // 7 jours de validité hors-ligne
        }),
      ],
    }),
  },
  // Intercepter les mutations (POST, PUT, PATCH) vers l'API quand on est hors-ligne
  {
    matcher: ({ request, url }) =>
      ['POST', 'PUT', 'PATCH'].includes(request.method) && url.pathname.startsWith('/api/'),
    handler: new NetworkOnly({
      plugins: [bgSyncPlugin],
    }),
  },
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: customCaching,
});

serwist.addEventListeners();
