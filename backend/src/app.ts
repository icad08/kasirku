import express, { Express, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import Database from 'better-sqlite3';
import { createDatabase, seedProducts } from './db';
import { AppError } from './errors';
import { createProductsRouter } from './routes/products';
import { createTransactionsRouter } from './routes/transactions';
import { createReportsRouter } from './routes/reports';
import { ApiErrorResponse } from './types';

export interface CreateAppOptions {
  dbPath?: string;
  autoSeed?: boolean;
}

export interface KasirKuApp {
  app: Express;
  db: Database.Database;
}

export function createApp(options: CreateAppOptions = {}): KasirKuApp {
  const { dbPath, autoSeed = true } = options;
  const db = createDatabase(dbPath);

  if (autoSeed) {
    seedProducts(db);
  }

  const app = express();

  app.use(cors());
  app.use(express.json());

  // Serve local product SVG illustrations statically
  const imagesDir = path.resolve(__dirname, '../public/images');
  app.use(
    '/images',
    express.static(imagesDir, {
      maxAge: '1d',
    })
  );

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'kasirku-backend' });
  });

  // REST API routes
  app.use('/api/products', createProductsRouter(db));
  app.use('/api/transactions', createTransactionsRouter(db));
  app.use('/api/reports', createReportsRouter(db));

  // API 404 handler
  app.use('/api', (_req: Request, res: Response) => {
    const payload: ApiErrorResponse = {
      error: 'Endpoint tidak ditemukan',
      code: 'NOT_FOUND',
    };
    res.status(404).json(payload);
  });

  // Centralized JSON error handler
  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      _next: NextFunction
    ): void => {
      if (err instanceof AppError) {
        const payload: ApiErrorResponse = {
          error: err.message,
          code: err.code,
        };
        if (err.details !== undefined) {
          payload.details = err.details;
        }
        res.status(err.statusCode).json(payload);
        return;
      }

      if (
        err instanceof SyntaxError &&
        typeof (err as { status?: number }).status === 'number' &&
        (err as { status?: number }).status === 400
      ) {
        const payload: ApiErrorResponse = {
          error: 'Body request bukan JSON yang valid',
          code: 'VALIDATION_ERROR',
        };
        res.status(400).json(payload);
        return;
      }

      console.error('[KasirKu Backend Error]', err);
      const payload: ApiErrorResponse = {
        error: 'Terjadi kesalahan internal pada server',
        code: 'INTERNAL_ERROR',
      };
      res.status(500).json(payload);
    }
  );

  return { app, db };
}
