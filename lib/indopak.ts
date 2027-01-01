/**
 * Quran.com's Indo-Pak text uses a few Private Use Area code points that only
 * its own font can draw. Elsewhere phones fill them in from another font, often
 * a Chinese one, so they are taken out. A pause mark left after a space is put
 * back on its word, where it would otherwise sit on an empty circle.
 */
export function cleanIndopak(text: string): string {
  return text
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\s+(?=[\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED])/g, '')
    .trim();
}
