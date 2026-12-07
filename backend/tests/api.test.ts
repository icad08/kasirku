import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp, KasirKuApp } from '../src/app';
import { seedProducts } from '../src/db';
import { Product, ReportSummary, Transaction } from '../src/types';

let instance: KasirKuApp;
let server: http.Server;
let tempDir: string;

interface MockSocket extends Duplex {
  remoteAddress?: string;
  setTimeout: (msecs: number, cb?: () => void) => MockSocket;
  setNoDelay: () => MockSocket;
  setKeepAlive: () => MockSocket;
}

function createSocketPair(): [MockSocket, MockSocket] {
  let clientSide!: MockSocket;
  let serverSide!: MockSocket;

  const makeHalf = (peerGetter: () => MockSocket): MockSocket => {
    const stream = new Duplex({
      read() {
        // Pushed by peer
      },
      write(chunk, _encoding, callback) {
        peerGetter().push(chunk);
        callback();
      },
      final(callback) {
        peerGetter().push(null);
        callback();
      },
    }) as MockSocket;

    stream.remoteAddress = '127.0.0.1';
    stream.setTimeout = () => stream;
    stream.setNoDelay = () => stream;
    stream.setKeepAlive = () => stream;
    return stream;
  };

  clientSide = makeHalf(() => serverSide);
  serverSide = makeHalf(() => clientSide);
  return [clientSide, serverSide];
}

function requestRaw(
  urlPath: string,
  options: { method?: string; body?: string; headers?: Record<string, string> } = {}
): Promise<{ status: number; text: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const [clientSocket, serverSocket] = createSocketPair();
    server.emit('connection', serverSocket);

    const payload = options.body;
    const headers: Record<string, string> = {
      Host: 'localhost:3001',
      Connection: 'close',
      ...(options.headers ?? {}),
    };
    if (payload !== undefined) {
      headers['Content-Length'] = String(Buffer.byteLength(payload));
    }

    const req = http.request(
      {
        method: options.method ?? 'GET',
        path: urlPath,
        headers,
        createConnection: () => clientSocket as unknown as import('node:net').Socket,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode ?? 0,
            text: Buffer.concat(chunks).toString('utf8'),
            headers: res.headers,
          });
        });
      }
    );

    req.on('error', reject);
    if (payload !== undefined) {
      req.write(payload);
    }
    req.end();
  });
}

async function requestJson<T = unknown>(
  urlPath: string,
  options: { method?: string; body?: unknown } = {}
): Promise<{ status: number; body: T; headers: http.IncomingHttpHeaders }> {
  const res = await requestRaw(urlPath, {
    method: options.method ?? 'GET',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });
  return {
    status: res.status,
    body: JSON.parse(res.text) as T,
    headers: res.headers,
  };
}

describe('KasirKu Backend REST API', () => {
  before(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kasirku-test-'));
    const dbPath = path.join(tempDir, 'test.db');
    instance = createApp({ dbPath, autoSeed: true });
    server = http.createServer(instance.app);
  });

  after(() => {
    instance.db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('GET /api/health returns ok status', async () => {
    const { status, body, headers } = await requestJson<{
      status: string;
      service: string;
    }>('/api/health');
    assert.equal(status, 200);
    assert.match(String(headers['content-type']), /application\/json/);
    assert.deepEqual(body, { status: 'ok', service: 'kasirku-backend' });
  });

  it('auto-seeds >= 10 products across Kopi, Non-Kopi, and Makanan and serves static SVG images', async () => {
    const { status, body } = await requestJson<{ data: Product[] }>(
      '/api/products'
    );
    assert.equal(status, 200);
    assert.ok(
      body.data.length >= 12,
      `Expected >= 12 products, got ${body.data.length}`
    );

    const categories = new Set(body.data.map((p) => p.category));
    assert.ok(categories.has('Kopi'));
    assert.ok(categories.has('Non-Kopi'));
    assert.ok(categories.has('Makanan'));

    // Verify category filter & search
    const kopiRes = await requestJson<{ data: Product[] }>(
      '/api/products?category=Kopi'
    );
    assert.equal(kopiRes.status, 200);
    assert.equal(kopiRes.body.data.length, 5);
    assert.ok(kopiRes.body.data.every((p) => p.category === 'Kopi'));

    const searchRes = await requestJson<{ data: Product[] }>(
      '/api/products?search=aren'
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].name, 'Kopi Susu Gula Aren');

    // Verify every seeded product image SVG is served statically with 200 OK
    for (const product of body.data) {
      assert.ok(product.image_url.startsWith('/images/'));
      const imgRes = await requestRaw(product.image_url);
      assert.equal(imgRes.status, 200, `Missing image ${product.image_url}`);
      assert.ok(imgRes.text.includes('<svg'));
    }

    // Verify seedProducts without reset is idempotent
    const secondSeed = seedProducts(instance.db, { reset: false });
    assert.equal(secondSeed.seeded, false);
  });

  it('supports full Product CRUD and PATCH stock updates', async () => {
    // POST create
    const createRes = await requestJson<{ data: Product }>('/api/products', {
      method: 'POST',
      body: {
        name: 'Es Kopi Pandan',
        category: 'Kopi',
        price: 24000,
        stock: 10,
        image_url: '/images/kopi-susu-gula-aren.svg',
      },
    });
    assert.equal(createRes.status, 201);
    const created = createRes.body.data;
    assert.equal(created.name, 'Es Kopi Pandan');
    assert.equal(created.price, 24000);
    assert.equal(created.stock, 10);

    // GET by id
    const getRes = await requestJson<{ data: Product }>(
      `/api/products/${created.id}`
    );
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.id, created.id);

    // PUT update
    const putRes = await requestJson<{ data: Product }>(
      `/api/products/${created.id}`,
      {
        method: 'PUT',
        body: {
          name: 'Es Kopi Pandan Spesial',
          price: 26000,
        },
      }
    );
    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.data.name, 'Es Kopi Pandan Spesial');
    assert.equal(putRes.body.data.price, 26000);

    // PATCH stock delta (+5)
    const patchDeltaRes = await requestJson<{ data: Product }>(
      `/api/products/${created.id}/stock`,
      {
        method: 'PATCH',
        body: { delta: 5 },
      }
    );
    assert.equal(patchDeltaRes.status, 200);
    assert.equal(patchDeltaRes.body.data.stock, 15);

    // PATCH stock absolute
    const patchAbsRes = await requestJson<{ data: Product }>(
      `/api/products/${created.id}/stock`,
      {
        method: 'PATCH',
        body: { stock: 8 },
      }
    );
    assert.equal(patchAbsRes.status, 200);
    assert.equal(patchAbsRes.body.data.stock, 8);

    // PATCH stock resulting < 0 fails with 400
    const patchNegRes = await requestJson<{ error: string; code: string }>(
      `/api/products/${created.id}/stock`,
      {
        method: 'PATCH',
        body: { delta: -20 },
      }
    );
    assert.equal(patchNegRes.status, 400);
    assert.equal(patchNegRes.body.code, 'VALIDATION_ERROR');

    // DELETE
    const delRes = await requestJson<{ message: string; id: number }>(
      `/api/products/${created.id}`,
      { method: 'DELETE' }
    );
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.id, created.id);

    // GET deleted -> 404
    const notFoundRes = await requestJson<{ error: string; code: string }>(
      `/api/products/${created.id}`
    );
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.code, 'NOT_FOUND');
  });

  it('rejects transaction with 400 INSUFFICIENT_STOCK and leaves stock unchanged atomically', async () => {
    const productsBefore = (
      await requestJson<{ data: Product[] }>('/api/products')
    ).body.data;
    const kopiAren = productsBefore.find(
      (p) => p.name === 'Kopi Susu Gula Aren'
    )!;
    const croissant = productsBefore.find(
      (p) => p.name === 'Croissant Butter'
    )!;

    const res = await requestJson<{
      error: string;
      code: string;
      details: Array<{
        product_id: number;
        product_name: string;
        requested: number;
        available: number;
      }>;
    }>('/api/transactions', {
      method: 'POST',
      body: {
        items: [
          { product_id: kopiAren.id, quantity: 2 }, // valid
          { product_id: croissant.id, quantity: croissant.stock + 5 }, // exceeds stock
        ],
        payment_method: 'Tunai',
        cash_received: 5000000,
      },
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.code, 'INSUFFICIENT_STOCK');
    assert.equal(res.body.details.length, 1);
    assert.equal(res.body.details[0].product_id, croissant.id);
    assert.equal(res.body.details[0].available, croissant.stock);

    // Verify neither product's stock changed
    const kopiAfter = (
      await requestJson<{ data: Product }>(`/api/products/${kopiAren.id}`)
    ).body.data;
    const croissantAfter = (
      await requestJson<{ data: Product }>(`/api/products/${croissant.id}`)
    ).body.data;
    assert.equal(kopiAfter.stock, kopiAren.stock);
    assert.equal(croissantAfter.stock, croissant.stock);
  });

  it('creates Tunai & QRIS transactions, calculates PPN 10% and change accurately, and decrements stock', async () => {
    const productsBefore = (
      await requestJson<{ data: Product[] }>('/api/products')
    ).body.data;
    const kopiAren = productsBefore.find(
      (p) => p.name === 'Kopi Susu Gula Aren'
    )!; // 22000
    const riceBowl = productsBefore.find(
      (p) => p.name === 'Rice Bowl Chicken Teriyaki'
    )!; // 32000
    const matcha = productsBefore.find((p) => p.name === 'Matcha Latte')!; // 26000

    // Test Tunai insufficient payment -> 400 INSUFFICIENT_PAYMENT
    const lowCashRes = await requestJson<{ error: string; code: string }>(
      '/api/transactions',
      {
        method: 'POST',
        body: {
          items: [{ product_id: kopiAren.id, quantity: 1 }],
          payment_method: 'Tunai',
          cash_received: 20000, // total is 24200
        },
      }
    );
    assert.equal(lowCashRes.status, 400);
    assert.equal(lowCashRes.body.code, 'INSUFFICIENT_PAYMENT');

    // Valid Tunai checkout with duplicate product_id merged (1 + 1 = 2 Kopi Aren + 1 Rice Bowl)
    // Subtotal = 2 * 22000 + 32000 = 76000; PPN 10% = 7600; Total = 83600
    const tunaiRes = await requestJson<{ data: Transaction }>(
      '/api/transactions',
      {
        method: 'POST',
        body: {
          items: [
            { product_id: kopiAren.id, quantity: 1 },
            { product_id: kopiAren.id, quantity: 1 },
            { product_id: riceBowl.id, quantity: 1 },
          ],
          payment_method: 'Tunai',
          cash_received: 100000,
        },
      }
    );
    assert.equal(tunaiRes.status, 201);
    const tx1 = tunaiRes.body.data;
    assert.match(tx1.invoice_no, /^INV-\d{8}-0001$/);
    assert.equal(tx1.subtotal_amount, 76000);
    assert.equal(tx1.tax_amount, 7600);
    assert.equal(tx1.total_amount, 83600);
    assert.equal(tx1.payment_method, 'Tunai');
    assert.equal(tx1.cash_received, 100000);
    assert.equal(tx1.change_amount, 16400);
    assert.equal(tx1.items.length, 2);
    assert.equal(tx1.items[0].quantity, 2);
    assert.equal(tx1.items[0].subtotal, 44000);

    // Valid QRIS checkout (3 Matcha Latte = 78000, PPN = 7800, Total = 85800)
    const qrisRes = await requestJson<{ data: Transaction }>(
      '/api/transactions',
      {
        method: 'POST',
        body: {
          items: [{ product_id: matcha.id, quantity: 3 }],
          payment_method: 'QRIS',
        },
      }
    );
    assert.equal(qrisRes.status, 201);
    const tx2 = qrisRes.body.data;
    assert.match(tx2.invoice_no, /^INV-\d{8}-0002$/);
    assert.equal(tx2.subtotal_amount, 78000);
    assert.equal(tx2.tax_amount, 7800);
    assert.equal(tx2.total_amount, 85800);
    assert.equal(tx2.payment_method, 'QRIS');
    assert.equal(tx2.cash_received, 85800);
    assert.equal(tx2.change_amount, 0);

    // Verify stocks decremented accurately
    const kopiAfter = (
      await requestJson<{ data: Product }>(`/api/products/${kopiAren.id}`)
    ).body.data;
    const riceAfter = (
      await requestJson<{ data: Product }>(`/api/products/${riceBowl.id}`)
    ).body.data;
    const matchaAfter = (
      await requestJson<{ data: Product }>(`/api/products/${matcha.id}`)
    ).body.data;
    assert.equal(kopiAfter.stock, kopiAren.stock - 2);
    assert.equal(riceAfter.stock, riceBowl.stock - 1);
    assert.equal(matchaAfter.stock, matcha.stock - 3);

    // Verify GET /api/transactions & GET /api/transactions/:id
    const listRes = await requestJson<{ data: Transaction[]; total: number }>(
      '/api/transactions'
    );
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.total, 2);
    assert.equal(listRes.body.data.length, 2);
    assert.equal(listRes.body.data[0].id, tx2.id); // newest first
    assert.equal(listRes.body.data[1].id, tx1.id);
    assert.equal(listRes.body.data[1].items.length, 2);

    const detailRes = await requestJson<{ data: Transaction }>(
      `/api/transactions/${tx1.id}`
    );
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.invoice_no, tx1.invoice_no);
    assert.equal(detailRes.body.data.items.length, 2);

    // Verify GET /api/reports/summary
    const summaryRes = await requestJson<{ data: ReportSummary }>(
      '/api/reports/summary'
    );
    assert.equal(summaryRes.status, 200);
    const summary = summaryRes.body.data;
    assert.equal(summary.today_subtotal, 76000 + 78000);
    assert.equal(summary.today_tax, 7600 + 7800);
    assert.equal(summary.today_revenue, 83600 + 85800);
    assert.equal(summary.today_transactions_count, 2);
    assert.equal(summary.today_items_sold, 6);
    assert.equal(summary.average_order_value, Math.round((83600 + 85800) / 2));
    assert.deepEqual(summary.payment_breakdown, {
      Tunai: { count: 1, total: 83600 },
      QRIS: { count: 1, total: 85800 },
    });
    assert.equal(summary.top_products[0].product_name, 'Matcha Latte');
    assert.equal(summary.top_products[0].total_quantity, 3);
    assert.equal(summary.top_products[1].product_name, 'Kopi Susu Gula Aren');
    assert.equal(summary.top_products[1].total_quantity, 2);
  });
});
