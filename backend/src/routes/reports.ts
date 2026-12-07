import { Router, Request, Response, NextFunction } from 'express';
import Database from 'better-sqlite3';
import { AppError } from '../errors';
import { PaymentMethod, ReportSummary, TopProductSummary } from '../types';

function isValidDateParam(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function createReportsRouter(db: Database.Database): Router {
  const router = Router();

  // GET /api/reports/summary?date=YYYY-MM-DD
  router.get('/summary', (req: Request, res: Response, next: NextFunction) => {
    try {
      let targetDate: string;
      const dateQuery =
        typeof req.query.date === 'string' ? req.query.date.trim() : '';

      if (dateQuery.length > 0) {
        if (!isValidDateParam(dateQuery)) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Format date wajib YYYY-MM-DD'
          );
        }
        targetDate = dateQuery;
      } else {
        const row = db
          .prepare("SELECT date('now', 'localtime') AS today")
          .get() as { today: string };
        targetDate = row.today;
      }

      const totals = db
        .prepare(
          `SELECT
             COALESCE(SUM(total_amount), 0) AS today_revenue,
             COALESCE(SUM(subtotal_amount), 0) AS today_subtotal,
             COALESCE(SUM(tax_amount), 0) AS today_tax,
             COUNT(*) AS today_transactions_count
           FROM transactions
           WHERE substr(created_at, 1, 10) = ?`
        )
        .get(targetDate) as {
        today_revenue: number;
        today_subtotal: number;
        today_tax: number;
        today_transactions_count: number;
      };

      const itemsRow = db
        .prepare(
          `SELECT COALESCE(SUM(ti.quantity), 0) AS today_items_sold
           FROM transaction_items ti
           JOIN transactions t ON t.id = ti.transaction_id
           WHERE substr(t.created_at, 1, 10) = ?`
        )
        .get(targetDate) as { today_items_sold: number };

      const topProducts = db
        .prepare(
          `SELECT
             ti.product_id,
             ti.product_name,
             SUM(ti.quantity) AS total_quantity,
             SUM(ti.subtotal) AS total_revenue
           FROM transaction_items ti
           JOIN transactions t ON t.id = ti.transaction_id
           WHERE substr(t.created_at, 1, 10) = ?
           GROUP BY ti.product_id, ti.product_name
           ORDER BY total_quantity DESC, total_revenue DESC
           LIMIT 5`
        )
        .all(targetDate) as TopProductSummary[];

      const paymentRows = db
        .prepare(
          `SELECT
             payment_method,
             COUNT(*) AS count,
             COALESCE(SUM(total_amount), 0) AS total
           FROM transactions
           WHERE substr(created_at, 1, 10) = ?
           GROUP BY payment_method`
        )
        .all(targetDate) as Array<{
        payment_method: PaymentMethod;
        count: number;
        total: number;
      }>;

      const paymentBreakdown: ReportSummary['payment_breakdown'] = {
        Tunai: { count: 0, total: 0 },
        QRIS: { count: 0, total: 0 },
      };

      for (const row of paymentRows) {
        if (row.payment_method === 'Tunai' || row.payment_method === 'QRIS') {
          paymentBreakdown[row.payment_method] = {
            count: row.count,
            total: row.total,
          };
        }
      }

      const averageOrderValue =
        totals.today_transactions_count > 0
          ? Math.round(totals.today_revenue / totals.today_transactions_count)
          : 0;

      const summary: ReportSummary = {
        date: targetDate,
        today_revenue: totals.today_revenue,
        today_subtotal: totals.today_subtotal,
        today_tax: totals.today_tax,
        today_transactions_count: totals.today_transactions_count,
        today_items_sold: itemsRow.today_items_sold,
        average_order_value: averageOrderValue,
        top_products: topProducts,
        payment_breakdown: paymentBreakdown,
      };

      res.json({ data: summary });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
