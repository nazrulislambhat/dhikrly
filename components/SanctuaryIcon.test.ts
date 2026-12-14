import { describe, expect, it } from 'vitest';
import { SANCTUARY_GLYPHS, circlePath } from './SanctuaryIcon';

describe('Sanctuary icon set', () => {
  it('gives every glyph at least one drawable path', () => {
    for (const [name, glyph] of Object.entries(SANCTUARY_GLYPHS)) {
      expect(Boolean(glyph.stroke || glyph.fill), name).toBe(true);
      for (const d of [glyph.stroke, glyph.fill]) {
        if (d) expect(d, name).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it('builds closed circle paths', () => {
    expect(circlePath(12, 12, 2)).toBe('M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z');
  });
});
