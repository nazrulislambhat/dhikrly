import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import DhikrlyProModal from '@/components/DhikrlyProModal';

describe('DhikrlyProModal (We Work on Donations & Out-of-Pocket Sustainability)', () => {
  it('renders the donations modal with out-of-pocket reality and subscription prevention messaging', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(DhikrlyProModal, {
        dark: false,
        onClose: vi.fn(),
      })
    );

    // Header & Title
    expect(html).toContain('We Work On Donations');
    expect(html).toContain('100% Free Waqf');

    // Paying out of pocket
    expect(html).toContain('We Are Paying Out of Pocket for Everything');
    expect(html).toContain('paying out of our own pocket for everything');

    // Easier if you donate
    expect(html).toContain('It Would Be Easier If You Donate');
    expect(html).toContain('It would be so much easier if you donate');

    // Subscription modal prevention
    expect(html).toContain('prevents us from having to put up a subscription modal');
    expect(html).toContain('if server bills outgrow what we can personally pay out of pocket in the future, we may be forced to introduce a subscription model');

    // Buy Me a Coffee link
    expect(html).toContain('https://buymeacoffee.com/nazrulislambhat');
    expect(html).toContain('Support via Buy Me a Coffee');

    // Unlocked features
    expect(html).toContain('Currently 100% Free &amp; Unlocked For You');
  });

  it('renders cleanly in dark mode', () => {
    const html = ReactDOMServer.renderToString(
      React.createElement(DhikrlyProModal, {
        dark: true,
        onClose: vi.fn(),
      })
    );

    expect(html).toContain('data-theme="onyx"');
    expect(html).toContain('bg-bg-raised');
    expect(html).toContain('We Work On Donations');
  });
});

