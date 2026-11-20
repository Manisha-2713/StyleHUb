import mongoose from 'mongoose';

/** The categories the store started with (created on first start if the collection is empty). */
export const DEFAULT_CATEGORIES = [
  { name: 'Topwear' },
  { name: 'Bottomwear' },
  { name: 'Dresses' },
  { name: 'Ethnic Wear' },
  { name: 'Winter Wear' },
  { name: 'Nightwear' },
  { name: 'Footwear' },
  { name: 'Bags', showInAccessories: true },
  { name: 'Watches', showInAccessories: true },
  { name: 'Jewellery', showInAccessories: true },
  { name: 'Eyewear', showInAccessories: true },
  { name: 'Accessories', showInAccessories: true },
].map((c, i) => ({ showInAccessories: false, sortOrder: (i + 1) * 10, ...c }));

/** Default categories shown on the Accessories page (used by seed data and tests). */
export const DEFAULT_ACCESSORY_CATEGORIES = DEFAULT_CATEGORIES.filter((c) => c.showInAccessories).map((c) => c.name);

export const categoryKey = (name) => String(name).trim().toLowerCase();

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    // lower-case copy so "footwear" and "Footwear" can't both exist
    key: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '', maxlength: 300 },
    sortOrder: { type: Number, default: 0 },
    // products in this category appear on the Accessories page
    showInAccessories: { type: Boolean, default: false },
  },
  { timestamps: true }
);

categorySchema.pre('validate', function setKeys() {
  if (this.name) {
    this.key = categoryKey(this.name);
    this.slug = this.key.replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'category';
  }
});

categorySchema.index({ sortOrder: 1, name: 1 });

/** Category names in display order. */
export async function categoryNames(filter = {}) {
  const cats = await mongoose.model('Category').find(filter).sort({ sortOrder: 1, name: 1 }).select('name').lean();
  return cats.map((c) => c.name);
}

export default mongoose.model('Category', categorySchema);
