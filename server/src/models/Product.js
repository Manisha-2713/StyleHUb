import mongoose from 'mongoose';

export const GENDERS = ['Men', 'Women', 'Unisex', 'Kids'];
export const CATEGORIES = [
  'Topwear', 'Bottomwear', 'Dresses', 'Ethnic Wear', 'Winter Wear', 'Nightwear',
  'Footwear', 'Bags', 'Watches', 'Jewellery', 'Eyewear', 'Accessories',
];
// Categories shown on the Accessories page
export const ACCESSORY_CATEGORIES = ['Bags', 'Watches', 'Jewellery', 'Eyewear', 'Accessories'];

const sizeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, default: '', trim: true, maxlength: 60 },
    description: { type: String, default: '', maxlength: 2000 },
    gender: { type: String, enum: GENDERS, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    images: {
      type: [String],
      validate: { validator: (v) => v.length > 0, message: 'At least one image is required' },
    },
    price: { type: Number, required: true, min: 1 },
    oldPrice: { type: Number, required: true, min: 1 },
    discountPercent: { type: Number, default: 0 },
    badge: { type: String, enum: ['', 'New', 'Best Seller', 'Sale'], default: '' },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    sizes: {
      type: [sizeSchema],
      validate: { validator: (v) => v.length > 0, message: 'At least one size is required' },
    },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isOnSale: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.virtual('totalStock').get(function totalStock() {
  return (this.sizes || []).reduce((n, s) => n + s.stock, 0);
});

productSchema.pre('validate', function computeFields() {
  if (!this.slug && this.name) this.slug = slugify(this.name);
  if (this.oldPrice < this.price) this.oldPrice = this.price;
  this.discountPercent = this.oldPrice > 0 ? Math.round(((this.oldPrice - this.price) / this.oldPrice) * 100) : 0;
});

productSchema.index({ gender: 1, category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });

export default mongoose.model('Product', productSchema);
