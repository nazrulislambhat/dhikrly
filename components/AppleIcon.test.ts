import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AppleIcon from './AppleIcon';

describe('AppleIcon', () => {
  it('renders authentic Apple logo vector SVG', () => {
    const html = renderToStaticMarkup(React.createElement(AppleIcon, { className: 'h-4 w-4 text-white' }));
    
    // Must be an SVG element
    expect(html).toContain('<svg');
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain('class="h-4 w-4 text-white"');
    expect(html).toContain('fill="currentColor"');

    // Must contain the authentic Apple bite & leaf silhouette path
    expect(html).toContain('M18.71 19.5');
    expect(html).toContain('M15.97 4.17');
  });

  it('allows overriding props and accessible aria attributes', () => {
    const html = renderToStaticMarkup(
      React.createElement(AppleIcon, { 'aria-label': 'Apple macOS logo', id: 'mac-apple-icon' })
    );
    expect(html).toContain('aria-label="Apple macOS logo"');
    expect(html).toContain('id="mac-apple-icon"');
  });
});
