import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import ProGateCard from '@/components/ProGateCard';
import { openProModal } from '@/hooks/usePro';

describe('ProGateCard (100% Free Waqf Mode)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders ProGateCard with title, highlights, and unlocked status cleanly', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(ProGateCard, {
        title: 'Spiritual Insights & Analytics',
        subtitle: 'Comprehensive Self-Accounting',
        description: 'Deep habit heatmaps and metrics.',
        highlights: ['Full prayer breakdown', 'Khatmah velocity forecasting'],
      })
    );

    expect(html).toContain('Spiritual Insights &amp; Analytics');
    expect(html).toContain('Comprehensive Self-Accounting');
    expect(html).toContain('Feature Unlocked');
    expect(html).toContain('Full prayer breakdown');
    expect(html).toContain('100% Free Waqf');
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
