/**
 * Client-side script loader for Razorpay Checkout (https://checkout.razorpay.com/v1/checkout.js).
 * Avoids loading the script globally on pages where checkout is not needed.
 */

declare global {
  interface Window {
    Razorpay?: any;
  }
}

let loadPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }

  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise<boolean>((resolve) => {
    // Check if script tag is already in DOM
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.warn('[loadRazorpayScript] Failed to load Razorpay checkout script');
      resolve(false);
    };

    document.body.appendChild(script);
  });

  return loadPromise;
}

