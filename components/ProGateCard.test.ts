import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import ProGateCard from '@/components/ProGateCard';
import { openProModal } from '@/hooks/usePro';

describe('ProGateCard and paywall gating', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders ProGateCard with title, highlights, and unlock buttons cleanly', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(ProGateCard, {
        title: 'Spiritual Insights & Analytics',
        subtitle: 'Comprehensive Self-Accounting',
        description: 'Unlock habit heatmaps and deep metrics.',
        highlights: ['Full prayer breakdown', 'Khatmah velocity forecasting'],
      })
    );

    expect(html).toContain('Spiritual Insights &amp; Analytics');
    expect(html).toContain('Comprehensive Self-Accounting');
    expect(html).toContain('Unlock Dhikrly Pro');
    expect(html).toContain('Full prayer breakdown');
    expect(html).toContain('Have a Promo Voucher?');
  });

  it('openProModal dispatches dhikrly:open-pro-modal custom window event', () => {
    let dispatchedEvent: any = null;
    (global as any).window = {
      dispatchEvent: (evt: any) => {
        dispatchedEvent = evt;
      },
    };
    (global as any).CustomEvent = class {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    };

    openProModal();
    expect(dispatchedEvent?.type).toBe('dhikrly:open-pro-modal');
  });
});
