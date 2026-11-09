'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function ScrollRevealProvider() {
  const pathname = usePathname();

  useEffect(() => {
    // If reduced motion is requested, immediately reveal everything
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      document.querySelectorAll('.scroll-reveal, .scroll-reveal-text, .scroll-reveal-mask, [data-scroll-reveal]').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.scroll-reveal, .scroll-reveal-text, .scroll-reveal-mask, [data-scroll-reveal]').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    const observeTargets = () => {
      const elements = document.querySelectorAll(
        '.scroll-reveal:not(.is-visible), .scroll-reveal-text:not(.is-visible), .scroll-reveal-mask:not(.is-visible), [data-scroll-reveal]:not(.is-visible)'
      );
      elements.forEach((el) => observer.observe(el));
    };

    // Initial pass
    observeTargets();

    // Coalesce DOM mutations through requestAnimationFrame so high-frequency updates
    // (e.g., download progress indicators) never force synchronous full-document scans.
    let rafId: number | null = null;
    const scheduleObserve = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        observeTargets();
      });
    };

    const mutationObserver = new MutationObserver(() => {
      scheduleObserve();
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  return null;
}

