/**
 * Barcode forms worth trying. UPC-A (12 digits) and EAN-13 are the same number
 * with or without a leading zero, and databases store one or the other.
 */
export function barcodeCandidates(input: string): string[] {
  const digits = input.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 14) return [];
  const out = new Set<string>([digits]);
  if (digits.length === 12) out.add(`0${digits}`);
  if (digits.length === 13 && digits.startsWith('0')) out.add(digits.slice(1));
  if (digits.length === 14 && digits.startsWith('0')) {
    out.add(digits.slice(1));
    if (digits.startsWith('00')) out.add(digits.slice(2));
  }
  return [...out];
}
