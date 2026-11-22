'use client';

import { useEffect } from 'react';

export function useServiceWorker() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Unregister any active service workers in development to eliminate dev server fetch errors
    const isDev = process.env.NODE_ENV === 'development';

    if (isDev) {
      // Unregister any active service workers on localhost to eliminate proxy/caching overhead and dev server fetch errors
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const reg of registrations) {
            reg.unregister();
          }
        });
      }
      return;
    }

    if (!('serviceWorker' in navigator)) return;

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (
              worker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              console.info('[SW] New version available.');
            }
          });
        });

        console.info('[SW] Registered:', registration.scope);
      } catch (err) {
        console.warn('[SW] Registration failed:', err);
      }
    };

    register();
  }, []);
}
