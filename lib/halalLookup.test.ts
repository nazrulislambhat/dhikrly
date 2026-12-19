import { describe, expect, it } from 'vitest';
import { barcodeCandidates } from './halalLookup';
import { analyzeIngredients } from './halalData';

describe('barcodeCandidates', () => {
  it('tries UPC-A with and without the leading zero', () => {
    expect(barcodeCandidates('012345678905')).toEqual(['012345678905', '0012345678905']);
    expect(barcodeCandidates('0012345678905')).toEqual(['0012345678905', '012345678905']);
  });
  it('ignores spaces and dashes, and refuses non-barcodes', () => {
    expect(barcodeCandidates('8 901058 851421')).toEqual(['8901058851421']);
    expect(barcodeCandidates('123')).toEqual([]);
  });
});

describe('analyzeIngredients', () => {
  it('finds E-numbers written with a space or dash', () => {
    const r = analyzeIngredients({ ingredientsText: 'Sugar, emulsifier (E 471), colour (E-120)' });
    expect(r.flaggedAdditives.map((a) => a.code).sort()).toEqual(['E120', 'E471']);
    expect(r.overallStatus).toBe('haram');
  });
  it('does not flag E4710 as E471', () => {
    const r = analyzeIngredients({ ingredientsText: 'water, e4710' });
    expect(r.flaggedAdditives.some((a) => a.code === 'E471')).toBe(false);
  });
  it('asks for the list when a product has none', () => {
    const r = analyzeIngredients({ name: 'Biscuits', ingredientsText: '' });
    expect(r.noIngredients).toBe(true);
    expect(r.overallStatus).toBe('mushbooh');
  });
  it('reads additive tags from the database', () => {
    const r = analyzeIngredients({ ingredientsText: 'flour', additiveTags: ['en:e441'] });
    expect(r.flaggedAdditives[0].code).toBe('E441');
  });
});
