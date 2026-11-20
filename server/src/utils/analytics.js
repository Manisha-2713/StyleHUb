import Order from '../models/Order.js';
import { badRequest } from './http.js';

// The store works in Indian time; days are counted from midnight IST.
export const TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // India has no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 366;

const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
export const todayIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** Turns ?from=YYYY-MM-DD&to=YYYY-MM-DD (IST, inclusive) into a range; default = last 30 days. */
export function parseRange(query) {
  const to = query.to ? String(query.to) : todayIST();
  const from = query.from ? String(query.from) : addDays(to, -29);
  if (!isDay(from) || !isDay(to)) throw badRequest('Dates must look like YYYY-MM-DD');
  if (from > to) throw badRequest('The start date must be on or before the end date');
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
  if (days > MAX_DAYS) throw badRequest(`Please choose a range of at most ${MAX_DAYS} days`);
  return {
    from,
    to,
    days,
    start: new Date(`${from}T00:00:00.000+05:30`),
    end: new Date(`${to}T23:59:59.999+05:30`),
  };
}

/**
 * Sales analytics for a date range (orders by the day they were placed, cancelled orders excluded):
 *   salesByDay      — order value and paid revenue per day (every day present, zeros included)
 *   topProducts     — top 5 products by units sold
 *   salesByCategory — merchandise value per category (excludes shipping)
 * "Revenue" only ever counts orders whose payment status is Paid.
 */
export async function salesAnalytics(range) {
  const match = { createdAt: { $gte: range.start, $lte: range.end }, status: { $ne: 'Cancelled' } };
  const paid = { $eq: ['$paymentStatus', 'Paid'] };

  const [dayRows, totalsRows, productRows, categoryRows] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          orders: { $sum: 1 },
          sales: { $sum: '$amounts.total' },
          revenue: { $sum: { $cond: [paid, '$amounts.total', 0] } },
        },
      },
    ]),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          sales: { $sum: '$amounts.total' },
          revenue: { $sum: { $cond: [paid, '$amounts.total', 0] } },
          units: { $sum: { $sum: '$items.qty' } },
        },
      },
    ]),
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $last: '$items.name' },
          slug: { $last: '$items.slug' },
          units: { $sum: '$items.qty' },
          sales: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
        },
      },
      { $sort: { units: -1, sales: -1, name: 1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      // orders placed before items stored their category: look it up on the product
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'p', pipeline: [{ $project: { category: 1 } }] } },
      {
        $group: {
          _id: {
            $cond: [
              { $gt: [{ $strLenCP: { $ifNull: ['$items.category', ''] } }, 0] },
              '$items.category',
              { $ifNull: [{ $arrayElemAt: ['$p.category', 0] }, 'Other'] },
            ],
          },
          units: { $sum: '$items.qty' },
          sales: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
        },
      },
      { $sort: { sales: -1, _id: 1 } },
    ]),
  ]);

  const byDay = new Map(dayRows.map((r) => [r._id, r]));
  const salesByDay = [];
  for (let i = 0; i < range.days; i += 1) {
    const date = addDays(range.from, i);
    const r = byDay.get(date);
    salesByDay.push({ date, orders: r?.orders || 0, sales: r?.sales || 0, revenue: r?.revenue || 0 });
  }

  const t = totalsRows[0] || { orders: 0, sales: 0, revenue: 0, units: 0 };
  const categoryTotal = categoryRows.reduce((n, r) => n + r.sales, 0);

  return {
    range: { from: range.from, to: range.to, days: range.days, timezone: TIMEZONE },
    totals: {
      orders: t.orders,
      sales: t.sales,
      revenue: t.revenue,
      units: t.units,
      averageOrderValue: t.orders ? Math.round(t.sales / t.orders) : 0,
    },
    salesByDay,
    topProducts: productRows.map((r) => ({ productId: String(r._id), name: r.name, slug: r.slug, units: r.units, sales: r.sales })),
    salesByCategory: categoryRows.map((r) => ({
      category: r._id,
      units: r.units,
      sales: r.sales,
      share: categoryTotal ? Math.round((r.sales / categoryTotal) * 1000) / 10 : 0,
    })),
  };
}
