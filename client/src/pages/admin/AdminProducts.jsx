import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, toQuery } from '../../api.js';
import { useUI } from '../../context/UIContext.jsx';
import { PageLoader } from '../../components/RequireAuth.jsx';
import { usePageTitle } from '../../components/Layout.jsx';
import { rupee } from '../../utils/format.js';
import useCategories from '../../hooks/useCategories.js';

// Keep in sync with server/src/models/Product.js (categories come from the database)
const GENDERS = ['Men', 'Women', 'Unisex', 'Kids'];
const BADGES = ['', 'New', 'Best Seller', 'Sale'];
const SIZE_PRESETS = {
  'Clothing (S–XXL)': ['S', 'M', 'L', 'XL', 'XXL'],
  'Women clothing (XS–XL)': ['XS', 'S', 'M', 'L', 'XL'],
  'Waist (28–36)': ['28', '30', '32', '34', '36'],
  'Men shoes (UK 6–11)': ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
  'Women shoes (UK 3–8)': ['UK 3', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'],
  'Kids (2–11 years)': ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y'],
  'Toddler (0–3 years)': ['0-6M', '6-12M', '1-2Y', '2-3Y'],
  'Kids shoes (UK 10C–2)': ['UK 10C', 'UK 11C', 'UK 12C', 'UK 13C', 'UK 1', 'UK 2'],
  'Free Size': ['Free Size'],
};

export function ProductsAdmin() {
  usePageTitle('Admin · Products');
  const { toast } = useUI();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api(`/admin/products${toQuery({ q, page, limit: 20 })}`, { signal: ctrl.signal })
        .then(setData)
        .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, page, reload]);

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This can't be undone. Past orders keep their copy of the product.`)) return;
    try {
      await api(`/admin/products/${p.id}`, { method: 'DELETE' });
      toast('Product deleted');
      setReload((n) => n + 1);
    } catch (e) {
      toast(e.message);
    }
  };

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Products {data && <span className="title-count">({data.total})</span>}</h1>
        <div className="admin-head-actions">
          <input className="admin-search" type="search" placeholder="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <Link to="/admin/products/new" className="btn btn-dark">+ Add product</Link>
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      {!data ? <PageLoader /> : (
        <>
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Tags</th><th /></tr></thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p.id} className={p.isActive ? '' : 'row-muted'}>
                    <td>
                      <div className="table-product">
                        <img src={p.images[0]} alt="" />
                        <div>
                          <Link to={`/admin/products/${p.id}`}>{p.name}</Link>
                          {!p.isActive && <span className="role-tag">hidden</span>}
                        </div>
                      </div>
                    </td>
                    <td>{p.gender} · {p.category}</td>
                    <td>{rupee(p.price)}<br /><s className="muted-text">{rupee(p.oldPrice)}</s></td>
                    <td className={p.totalStock === 0 ? 'text-danger' : p.totalStock <= 10 ? 'text-warn' : ''}>{p.totalStock}</td>
                    <td className="tag-cell">
                      {p.isFeatured && <span className="role-tag">featured</span>}
                      {p.isNewArrival && <span className="role-tag">new</span>}
                      {p.isOnSale && <span className="role-tag">sale</span>}
                    </td>
                    <td className="row-actions">
                      <Link to={`/admin/products/${p.id}`}>Edit</Link>
                      <button type="button" className="text-danger" onClick={() => remove(p)}>Delete</button>
                    </td>
                  </tr>
                ))}
                {data.products.length === 0 && <tr><td colSpan={6} className="muted-text">No products found.</td></tr>}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <nav className="pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>&larr; Prev</button>
              <span>Page {page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next &rarr;</button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

const EMPTY = {
  name: '', brand: '', description: '', gender: 'Men', category: '', images: [''], price: '', oldPrice: '',
  badge: '', rating: '4.5', sizes: [{ label: 'M', stock: 10 }], isFeatured: false, isNewArrival: false, isOnSale: false, isActive: true,
};

export function ProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  usePageTitle(isNew ? 'Admin · Add product' : 'Admin · Edit product');
  const navigate = useNavigate();
  const { toast } = useUI();
  const [form, setForm] = useState(isNew ? EMPTY : null);
  const { categories, error: catError } = useCategories();
  useEffect(() => {
    if (form && !form.category && categories.length) setForm((f) => ({ ...f, category: categories[0].name }));
  }, [form, categories]);
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isNew) { setForm(EMPTY); return; }
    api(`/admin/products/${id}`)
      .then(({ product: p }) => {
        setSlug(p.slug);
        setForm({
          name: p.name, brand: p.brand || '', description: p.description || '', gender: p.gender, category: p.category,
          images: p.images.length ? p.images : [''], price: String(p.price), oldPrice: String(p.oldPrice),
          badge: p.badge || '', rating: String(p.rating), sizes: p.sizes.map((s) => ({ ...s })),
          isFeatured: p.isFeatured, isNewArrival: p.isNewArrival, isOnSale: p.isOnSale, isActive: p.isActive,
        });
      })
      .catch((e) => setError(e.message));
  }, [id, isNew]);

  if (!form) return error ? <p className="form-error">{error}</p> : <PageLoader />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setImage = (i, v) => setForm((f) => ({ ...f, images: f.images.map((x, j) => (j === i ? v : x)) }));
  const setSize = (i, k, v) => setForm((f) => ({ ...f, sizes: f.sizes.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));
  const applyPreset = (name) => {
    if (!name) return;
    const keep = new Map(form.sizes.map((s) => [s.label, s.stock]));
    setForm((f) => ({ ...f, sizes: SIZE_PRESETS[name].map((label) => ({ label, stock: keep.get(label) ?? 10 })) }));
  };

  const price = Number(form.price);
  const mrp = Number(form.oldPrice || form.price);
  const discount = price > 0 && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = {
      ...form,
      images: form.images.map((s) => s.trim()).filter(Boolean),
      price: Number(form.price),
      oldPrice: Number(form.oldPrice || form.price),
      rating: Number(form.rating || 0),
      sizes: form.sizes.map((s) => ({ label: String(s.label).trim(), stock: Number(s.stock) })),
    };
    setBusy(true);
    try {
      if (isNew) await api('/admin/products', { method: 'POST', body });
      else await api(`/admin/products/${id}`, { method: 'PUT', body });
      toast(isNew ? 'Product added' : 'Product saved');
      navigate('/admin/products');
    } catch (err) {
      setError(err.message);
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <div className="admin-head">
        <h1 className="admin-title">{isNew ? 'Add product' : 'Edit product'}</h1>
        <div className="admin-head-actions">
          {!isNew && slug && <Link to={`/product/${slug}`} target="_blank" rel="noopener">View in store ↗</Link>}
          <Link to="/admin/products" className="btn btn-outline">Cancel</Link>
          <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
        </div>
      </div>
      {error && <p className="form-error banner" role="alert">{error}</p>}

      <div className="two-col admin-form">
        <div>
          <section className="card">
            <h2 className="card-title">Basic details</h2>
            <div className="row2">
              <div className="field"><label htmlFor="pfName">Name</label><input id="pfName" value={form.name} onChange={set('name')} maxLength={120} required /></div>
              <div className="field"><label htmlFor="pfBrand">Brand</label><input id="pfBrand" value={form.brand} onChange={set('brand')} maxLength={60} /></div>
            </div>
            <div className="field"><label htmlFor="pfDesc">Description</label><textarea id="pfDesc" rows={4} value={form.description} onChange={set('description')} maxLength={2000} /></div>
            <div className="row2">
              <div className="field"><label htmlFor="pfGender">Gender</label>
                <select id="pfGender" value={form.gender} onChange={set('gender')}>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select>
              </div>
              <div className="field"><label htmlFor="pfCat">Category</label>
                <select id="pfCat" value={form.category} onChange={set('category')}>
                  {!categories.length && <option value="">Loading…</option>}
                  {/* keep the product's current category selectable even if it was renamed meanwhile */}
                  {form.category && categories.length > 0 && !categories.some((c) => c.name === form.category) && <option>{form.category}</option>}
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                {catError && <p className="form-error">{catError}</p>}
                <Link to="/admin/categories" className="field-link">Manage categories</Link>
              </div>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">Pricing</h2>
            <div className="row3">
              <div className="field"><label htmlFor="pfPrice">Selling price (₹)</label><input id="pfPrice" type="number" min="1" value={form.price} onChange={set('price')} required /></div>
              <div className="field"><label htmlFor="pfMrp">MRP (₹)</label><input id="pfMrp" type="number" min="1" value={form.oldPrice} onChange={set('oldPrice')} placeholder="Same as price" /></div>
              <div className="field"><label htmlFor="pfRating">Rating (0–5)</label><input id="pfRating" type="number" min="0" max="5" step="0.1" value={form.rating} onChange={set('rating')} /></div>
            </div>
            <p className="muted-text">{discount > 0 ? `Customers see ${discount}% OFF` : 'No discount'}</p>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Sizes &amp; stock</h2>
              <select aria-label="Size preset" defaultValue="" onChange={(e) => { applyPreset(e.target.value); e.target.value = ''; }}>
                <option value="">Use a size preset…</option>
                {Object.keys(SIZE_PRESETS).map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            {form.sizes.map((s, i) => (
              <div className="size-row" key={i}>
                <input aria-label="Size label" value={s.label} maxLength={20} onChange={(e) => setSize(i, 'label', e.target.value)} placeholder="Size" />
                <input aria-label={`Stock for ${s.label}`} type="number" min="0" value={s.stock} onChange={(e) => setSize(i, 'stock', e.target.value)} placeholder="Stock" />
                <button type="button" className="text-danger" disabled={form.sizes.length === 1} onClick={() => setForm((f) => ({ ...f, sizes: f.sizes.filter((_, j) => j !== i) }))}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn btn-outline small" onClick={() => setForm((f) => ({ ...f, sizes: [...f.sizes, { label: '', stock: 0 }] }))}>+ Add size</button>
          </section>
        </div>

        <aside>
          <section className="card">
            <h2 className="card-title">Images</h2>
            {form.images[0] && /^https?:\/\//.test(form.images[0]) && <img className="admin-preview" src={form.images[0]} alt="Preview" />}
            {form.images.map((src, i) => (
              <div className="image-row" key={i}>
                <input aria-label={`Image URL ${i + 1}`} type="url" value={src} onChange={(e) => setImage(i, e.target.value)} placeholder="https://…" />
                {form.images.length > 1 && <button type="button" className="text-danger" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }))}>×</button>}
              </div>
            ))}
            {form.images.length < 8 && <button type="button" className="btn btn-outline small" onClick={() => setForm((f) => ({ ...f, images: [...f.images, ''] }))}>+ Add image</button>}
          </section>

          <section className="card">
            <h2 className="card-title">Visibility</h2>
            <div className="field"><label htmlFor="pfBadge">Badge</label>
              <select id="pfBadge" value={form.badge} onChange={set('badge')}>{BADGES.map((b) => <option key={b} value={b}>{b || 'None'}</option>)}</select>
            </div>
            <label className="filter-check"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Visible in store</label>
            <label className="filter-check"><input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} /> Featured on home page</label>
            <label className="filter-check"><input type="checkbox" checked={form.isNewArrival} onChange={set('isNewArrival')} /> Show in New Arrivals</label>
            <label className="filter-check"><input type="checkbox" checked={form.isOnSale} onChange={set('isOnSale')} /> Show in Sale</label>
          </section>
        </aside>
      </div>
    </form>
  );
}
