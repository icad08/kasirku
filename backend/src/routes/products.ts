import { Router, Request, Response, NextFunction } from 'express';
import Database from 'better-sqlite3';
import { AppError } from '../errors';
import { PRODUCT_CATEGORIES, Product, ProductCategory } from '../types';

function parsePositiveIntId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function isProductCategory(value: unknown): value is ProductCategory {
  return (
    typeof value === 'string' &&
    (PRODUCT_CATEGORIES as readonly string[]).includes(value)
  );
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function createProductsRouter(db: Database.Database): Router {
  const router = Router();

  // GET /api/products?search=&category=
  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const search =
        typeof req.query.search === 'string' ? req.query.search.trim() : '';
      const category =
        typeof req.query.category === 'string' ? req.query.category.trim() : '';

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (search.length > 0) {
        conditions.push('LOWER(name) LIKE LOWER(?)');
        params.push(`%${search}%`);
      }

      if (category.length > 0 && category !== 'Semua') {
        conditions.push('category = ?');
        params.push(category);
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const rows = db
        .prepare(`SELECT * FROM products ${whereClause} ORDER BY id ASC`)
        .all(...params) as Product[];

      res.json({ data: rows });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/products/:id
  router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (id === null) {
        throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
      }

      const product = db
        .prepare('SELECT * FROM products WHERE id = ?')
        .get(id) as Product | undefined;

      if (!product) {
        throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
      }

      res.json({ data: product });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/products
  router.post('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body ?? {};
      const { name, category, price, stock, image_url } = body;
      const errors: string[] = [];

      if (typeof name !== 'string' || name.trim().length === 0) {
        errors.push('name wajib berupa teks non-kosong');
      }
      if (!isProductCategory(category)) {
        errors.push(
          `category wajib salah satu dari: ${PRODUCT_CATEGORIES.join(', ')}`
        );
      }
      if (!isNonNegativeInt(price)) {
        errors.push('price wajib berupa bilangan bulat >= 0');
      }
      if (!isNonNegativeInt(stock)) {
        errors.push('stock wajib berupa bilangan bulat >= 0');
      }
      if (image_url !== undefined && typeof image_url !== 'string') {
        errors.push('image_url wajib berupa teks');
      }

      if (errors.length > 0) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Data produk tidak valid',
          errors
        );
      }

      const cleanName = (name as string).trim();
      const cleanImageUrl =
        typeof image_url === 'string' ? image_url.trim() : '';

      const result = db
        .prepare(
          `INSERT INTO products (name, category, price, stock, image_url)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(cleanName, category, price, stock, cleanImageUrl);

      const created = db
        .prepare('SELECT * FROM products WHERE id = ?')
        .get(result.lastInsertRowid) as Product;

      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  });

  // PUT /api/products/:id
  router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (id === null) {
        throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
      }

      const existing = db
        .prepare('SELECT * FROM products WHERE id = ?')
        .get(id) as Product | undefined;

      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
      }

      const body = req.body ?? {};
      const { name, category, price, stock, image_url } = body;

      const updates: string[] = [];
      const params: unknown[] = [];
      const errors: string[] = [];

      if (name !== undefined) {
        if (typeof name !== 'string' || name.trim().length === 0) {
          errors.push('name wajib berupa teks non-kosong');
        } else {
          updates.push('name = ?');
          params.push(name.trim());
        }
      }

      if (category !== undefined) {
        if (!isProductCategory(category)) {
          errors.push(
            `category wajib salah satu dari: ${PRODUCT_CATEGORIES.join(', ')}`
          );
        } else {
          updates.push('category = ?');
          params.push(category);
        }
      }

      if (price !== undefined) {
        if (!isNonNegativeInt(price)) {
          errors.push('price wajib berupa bilangan bulat >= 0');
        } else {
          updates.push('price = ?');
          params.push(price);
        }
      }

      if (stock !== undefined) {
        if (!isNonNegativeInt(stock)) {
          errors.push('stock wajib berupa bilangan bulat >= 0');
        } else {
          updates.push('stock = ?');
          params.push(stock);
        }
      }

      if (image_url !== undefined) {
        if (typeof image_url !== 'string') {
          errors.push('image_url wajib berupa teks');
        } else {
          updates.push('image_url = ?');
          params.push(image_url.trim());
        }
      }

      if (errors.length > 0) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Data pembaruan produk tidak valid',
          errors
        );
      }

      if (updates.length === 0) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Minimal satu field harus disertakan untuk pembaruan produk'
        );
      }

      updates.push("updated_at = datetime('now', 'localtime')");
      params.push(id);

      db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).run(
        ...params
      );

      const updated = db
        .prepare('SELECT * FROM products WHERE id = ?')
        .get(id) as Product;

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  // PATCH /api/products/:id/stock
  router.patch(
    '/:id/stock',
    (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = parsePositiveIntId(req.params.id);
        if (id === null) {
          throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
        }

        const existing = db
          .prepare('SELECT * FROM products WHERE id = ?')
          .get(id) as Product | undefined;

        if (!existing) {
          throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
        }

        const body = req.body ?? {};
        const hasStock = body.stock !== undefined;
        const hasDelta = body.delta !== undefined;

        if ((hasStock && hasDelta) || (!hasStock && !hasDelta)) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Sertakan salah satu dari field stock atau delta'
          );
        }

        let nextStock: number;
        if (hasStock) {
          if (!isNonNegativeInt(body.stock)) {
            throw new AppError(
              400,
              'VALIDATION_ERROR',
              'stock wajib berupa bilangan bulat >= 0'
            );
          }
          nextStock = body.stock;
        } else {
          if (typeof body.delta !== 'number' || !Number.isInteger(body.delta)) {
            throw new AppError(
              400,
              'VALIDATION_ERROR',
              'delta wajib berupa bilangan bulat'
            );
          }
          nextStock = existing.stock + body.delta;
        }

        if (nextStock < 0) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Stok hasil akhir tidak boleh kurang dari 0',
            { current_stock: existing.stock, requested_stock: nextStock }
          );
        }

        db.prepare(
          `UPDATE products
           SET stock = ?, updated_at = datetime('now', 'localtime')
           WHERE id = ?`
        ).run(nextStock, id);

        const updated = db
          .prepare('SELECT * FROM products WHERE id = ?')
          .get(id) as Product;

        res.json({ data: updated });
      } catch (err) {
        next(err);
      }
    }
  );

  // DELETE /api/products/:id
  router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntId(req.params.id);
      if (id === null) {
        throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
      }

      const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
      if (result.changes === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Produk tidak ditemukan');
      }

      res.json({ message: 'Produk berhasil dihapus', id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
