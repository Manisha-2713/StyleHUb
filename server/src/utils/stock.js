import Product from '../models/Product.js';
import { HttpError } from './http.js';

/**
 * Atomically takes stock for every line. If any line can't be fulfilled,
 * the lines already taken are put back and a 409 is thrown.
 */
export async function reserveStock(lines) {
  const done = [];
  for (const line of lines) {
    const result = await Product.updateOne(
      { _id: line.productId, isActive: true, sizes: { $elemMatch: { label: line.size, stock: { $gte: line.qty } } } },
      { $inc: { 'sizes.$.stock': -line.qty } }
    );
    if (result.modifiedCount !== 1) {
      await releaseStock(done);
      throw new HttpError(409, `${line.name} (${line.size}) has only limited stock left. Please update your cart.`);
    }
    done.push(line);
  }
}

/** Puts stock back (order cancelled or reservation rolled back). */
export async function releaseStock(lines) {
  for (const line of lines) {
    await Product.updateOne(
      { _id: line.productId ?? line.product, 'sizes.label': line.size },
      { $inc: { 'sizes.$.stock': line.qty } }
    );
  }
}
