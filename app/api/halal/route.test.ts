import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

function respond(status: number, body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
}

describe('/api/halal', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('tries the EAN-13 form when the UPC-A form is a 404', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.includes('/product/012345678905.json')) return respond(404, { status: 0 });
      if (url.includes('/product/0012345678905.json'))
        return respond(200, { status: 1, product: { product_name: 'Biscuits', ingredients_text: 'flour, E471' } });
      return respond(404, {});
    });
    vi.stubGlobal('fetch', fetchMock);
    const res = await GET(new Request('http://x/api/halal?barcode=012345678905'));
    const json = await res.json();
    expect(json).toMatchObject({ found: true, source: 'openfoodfacts', barcode: '0012345678905', name: 'Biscuits' });
  });

  it('falls back to UPCitemdb for the name', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) =>
      url.includes('upcitemdb') ? respond(200, { items: [{ title: 'Tea', brand: 'Leaf' }] }) : respond(404, { status: 0 }),
    ));
    const json = await (await GET(new Request('http://x/api/halal?barcode=8901058851421'))).json();
    expect(json).toMatchObject({ found: true, source: 'upcitemdb', name: 'Tea', ingredientsText: '' });
  });

  it('answers found: false instead of an error when nobody has it', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respond(404, {})));
    const res = await GET(new Request('http://x/api/halal?barcode=8901058851421'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ found: false, barcode: '8901058851421' });
  });

  it('rejects text that is not a barcode', async () => {
    const res = await GET(new Request('http://x/api/halal?barcode=abc'));
    expect(res.status).toBe(400);
  });
});
