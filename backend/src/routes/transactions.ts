import { Router, Request, Response, NextFunction } from 'express';
import Database from 'better-sqlite3';
import { AppError } from '../errors';
import {
  PAYMENT_METHODS,
  PaymentMethod,
  Product,
  Transaction,
  TransactionItem,
} from '../types';

interface TransactionRow {
  id: number;
  invoice_no: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  cash_received: number;
  change_amount: number;
  created_at: string;
}

interface IncomingItem {
  product_id: unknown;
  quantity: unknown;
}

function parsePositiveIntId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    typeof value === 'string' &&
    (PAYMENT_METHODS as readonly string[]).includes(value)
  );
}

function isValidDateParam(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function attachItemsToTransactions(
  db: Database.Database,
  rows: TransactionRow[]
): Transaction[] {
  if (rows.length === 0) {
    return [];
  }

  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(', ');
  const items = db
    .prepare(
      `SELECT * FROM transaction_items
       WHERE transaction_id IN (${placeholders})
       ORDER BY id ASC`
    )
    .all(...ids) as TransactionItem[];

  const grouped = new Map<number, TransactionItem[]>();
  for (const item of items) {
    const list = grouped.get(item.transaction_id) ?? [];
    list.push(item);
    grouped.set(item.transaction_id, list);
  }

  return rows.map((row) => ({
    ...row,
    items: grouped.get(row.id) ?? [],
  }));
}

export function createTransactionsRouter(db: Database.Database): Router {
  const router = Router();

  // POST /api/transactions
  router.post('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body ?? {};
      const { items, payment_method, cash_received } = body;

      if (!Array.isArray(items) || items.length === 0) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'items wajib berupa array non-kosong'
        );
      }

      // Validate and merge duplicate product_id quantities
      const mergedItems = new Map<number, number>();
      for (const rawItem of items as IncomingItem[]) {
        if (!rawItem || typeof rawItem !== 'object') {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Format item transaksi tidak valid'
          );
        }
        const productId = rawItem.product_id;
        const quantity = rawItem.quantity;

        if (
          typeof productId !== 'number' ||
          !Number.isInteger(productId) ||
          productId <= 0
        ) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'product_id wajib berupa bilangan bulat positif'
          );
        }
        if (
          typeof quantity !== 'number' ||
          !Number.isInteger(quantity) ||
          quantity <= 0
        ) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'quantity wajib berupa bilangan bulat > 0'
          );
        }

        mergedItems.set(
          productId,
          (mergedItems.get(productId) ?? 0) + quantity
        );
      }

      if (!isPaymentMethod(payment_method)) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          `payment_method wajib salah satu dari: ${PAYMENT_METHODS.join(', ')}`
        );
      }

      if (payment_method === 'Tunai') {
        if (
          typeof cash_received !== 'number' ||
          !Number.isInteger(cash_received) ||
          cash_received < 0
        ) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'cash_received wajib berupa bilangan bulat >= 0 untuk pembayaran Tunai'
          );
        }
      }

      const executeAtomicCheckout = db.transaction((): Transaction => {
        const selectProduct = db.prepare('SELECT * FROM products WHERE id = ?');
        const resolvedItems: Array<{
          product: Product;
          quantity: number;
          subtotal: number;
        }> = [];
        const insufficientDetails: Array<{
          product_id: number;
          product_name: string;
          requested: number;
          available: number;
        }> = [];

        for (const [productId, quantity] of mergedItems.entries()) {
          const product = selectProduct.get(productId) as Product | undefined;
          if (!product) {
            throw new AppError(
              404,
              'NOT_FOUND',
              `Produk dengan ID ${productId} tidak ditemukan`,
              { product_id: productId }
            );
          }

          if (product.stock < quantity) {
            insufficientDetails.push({
              product_id: product.id,
              product_name: product.name,
              requested: quantity,
              available: product.stock,
            });
          }

          resolvedItems.push({
            product,
            quantity,
            subtotal: product.price * quantity,
          });
        }

        if (insufficientDetails.length > 0) {
          throw new AppError(
            400,
            'INSUFFICIENT_STOCK',
            'Stok produk tidak mencukupi',
            insufficientDetails
          );
        }

        const subtotalAmount = resolvedItems.reduce(
          (sum, item) => sum + item.subtotal,
          0
        );
        const taxAmount = Math.round(subtotalAmount * 0.1);
        const totalAmount = subtotalAmount + taxAmount;

        let finalCashReceived: number;
        let changeAmount: number;

        if (payment_method === 'Tunai') {
          finalCashReceived = cash_received as number;
          if (finalCashReceived < totalAmount) {
            throw new AppError(
              400,
              'INSUFFICIENT_PAYMENT',
              'Uang diterima kurang dari total pembayaran',
              { total_amount: totalAmount, cash_received: finalCashReceived }
            );
          }
          changeAmount = finalCashReceived - totalAmount;
        } else {
          finalCashReceived = totalAmount;
          changeAmount = 0;
        }

        const { today, now_ts } = db
          .prepare(
            "SELECT date('now', 'localtime') AS today, datetime('now', 'localtime') AS now_ts"
          )
          .get() as { today: string; now_ts: string };

        const datePrefix = `INV-${today.replace(/-/g, '')}-`;
        const latestInvoice = db
          .prepare(
            `SELECT invoice_no FROM transactions
             WHERE invoice_no LIKE ?
             ORDER BY invoice_no DESC
             LIMIT 1`
          )
          .get(`${datePrefix}%`) as { invoice_no: string } | undefined;

        let nextSeq = 1;
        if (latestInvoice) {
          const suffix = latestInvoice.invoice_no.slice(datePrefix.length);
          const parsedSeq = Number.parseInt(suffix, 10);
          if (Number.isFinite(parsedSeq) && parsedSeq >= 1) {
            nextSeq = parsedSeq + 1;
          }
        }
        const invoiceNo = `${datePrefix}${String(nextSeq).padStart(4, '0')}`;

        const txResult = db
          .prepare(
            `INSERT INTO transactions (
               invoice_no,
               subtotal_amount,
               tax_amount,
               total_amount,
               payment_method,
               cash_received,
               change_amount,
               created_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            invoiceNo,
            subtotalAmount,
            taxAmount,
            totalAmount,
            payment_method,
            finalCashReceived,
            changeAmount,
            now_ts
          );

        const transactionId = Number(txResult.lastInsertRowid);

        const insertItem = db.prepare(
          `INSERT INTO transaction_items (
             transaction_id,
             product_id,
             product_name,
             unit_price,
             quantity,
             subtotal
           ) VALUES (?, ?, ?, ?, ?, ?)`
        );
        const decrementStock = db.prepare(
          `UPDATE products
           SET stock = stock - ?, updated_at = ?
           WHERE id = ?`
        );

        for (const item of resolvedItems) {
          insertItem.run(
            transactionId,
            item.product.id,
            item.product.name,
            item.product.price,
            item.quantity,
            item.subtotal
          );
          decrementStock.run(item.quantity, now_ts, item.product.id);
        }

        const createdRow = db
          .prepare('SELECT * FROM transactions WHERE id = ?')
          .get(transactionId) as TransactionRow;
        const createdItems = db
          .prepare(
            'SELECT * FROM transaction_items WHERE transaction_id = ? ORDER BY id ASC'
          )
          .all(transactionId) as TransactionItem[];

        return {
          ...createdRow,
          items: createdItems,
        };
      });

      const transaction = executeAtomicCheckout();
      res.status(201).json({ data: transaction });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/transactions?limit=50&offset=0&date=YYYY-MM-DD
  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      let limit = 50;
      if (req.query.limit !== undefined && req.query.limit !== '') {
        const parsed = Number(req.query.limit);
        if (!Number.isInteger(parsed) || parsed <= 0) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'limit wajib berupa bilangan bulat positif'
          );
        }
        limit = Math.min(parsed, 200);
      }

      let offset = 0;
      if (req.query.offset !== undefined && req.query.offset !== '') {
        const parsed = Number(req.query.offset);
        if (!Number.isInteger(parsed) || parsed < 0) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'offset wajib berupa bilangan bulat >= 0'
          );
        }
        offset = parsed;
      }

      const dateParam =
        typeof req.query.date === 'string' ? req.query.date.trim() : '';

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (dateParam.length > 0) {
        if (!isValidDateParam(dateParam)) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Format date wajib YYYY-MM-DD'
          );
        }
        conditions.push('substr(created_at, 1, 10) = ?');
        params.push(dateParam);
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const totalRow = db
        .prepare(`SELECT COUNT(*) AS total FROM transactions ${whereClause}`)
        .get(...params) as { total: number };

      const rows = db
        .prepare(
          `SELECT * FROM transactions ${whereClause}
           ORDER BY created_at DESC, id DESC
           LIMIT ? OFFSET ?`
        )
        .all(...params, limit, offset) as TransactionRow[];

      const data = attachItemsToTransactions(db, rows);
      res.json({ data, total: totalRow.total });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/transactions/:id
  router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (id === null) {
        throw new AppError(404, 'NOT_FOUND', 'Transaksi tidak ditemukan');
      }

      const row = db
        .prepare('SELECT * FROM transactions WHERE id = ?')
        .get(id) as TransactionRow | undefined;

      if (!row) {
        throw new AppError(404, 'NOT_FOUND', 'Transaksi tidak ditemukan');
      }

      const items = db
        .prepare(
          'SELECT * FROM transaction_items WHERE transaction_id = ? ORDER BY id ASC'
        )
        .all(id) as TransactionItem[];

      res.json({ data: { ...row, items } });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
