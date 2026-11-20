import mongoose from 'mongoose';

export const ORDER_STATUSES = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Refunded'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    // copied from the product at order time, for sales-by-category analytics
    category: { type: String, default: '' },
    image: { type: String, required: true },
    size: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true },
    oldPrice: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    address: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      pincode: { type: String, required: true },
      addressLine: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
    },
    paymentMethod: { type: String, enum: ['COD'], default: 'COD' },
    // Cash on Delivery: Pending until the order is delivered (then Paid automatically)
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Pending', index: true },
    paidAt: { type: Date },
    refundedAt: { type: Date },
    amounts: {
      mrp: { type: Number, required: true },
      subtotal: { type: Number, required: true },
      discount: { type: Number, required: true },
      shipping: { type: Number, required: true },
      total: { type: Number, required: true },
    },
    status: { type: String, enum: ORDER_STATUSES, default: 'Placed', index: true },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES },
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
