import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useUI } from '../../context/UIContext.jsx';
import { PageLoader } from '../../components/RequireAuth.jsx';
import { usePageTitle } from '../../components/Layout.jsx';
import { invalidateCategories } from '../../hooks/useCategories.js';

const BLANK = { name: '', description: '', sortOrder: '', showInAccessories: false };

/** Add, edit and delete product categories (stored in MongoDB). */
export default function AdminCategories() {
  usePageTitle('Admin · Categories');
  const { toast } = useUI();
  const [cats, setCats] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(BLANK);
  const [editing, setEditing] = useState(null); // category id being edited
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/admin/categories').then((d) => setCats(d.categories)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const startEdit = (c) => {
    setEditing(c.id);
    setForm({ name: c.name, description: c.description || '', sortOrder: String(c.sortOrder), showInAccessories: c.showInAccessories });
    setFormError('');
    window.scrollTo(0, 0);
  };
  const reset = () => { setEditing(null); setForm(BLANK); setFormError(''); };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setFormError('Please enter a category name.');
    const body = { name: form.name, description: form.description, showInAccessories: form.showInAccessories };
    if (form.sortOrder !== '') body.sortOrder = Number(form.sortOrder);
    setBusy(true);
    setFormError('');
    try {
      if (editing) {
        const d = await api(`/admin/categories/${editing}`, { method: 'PUT', body });
        toast(d.productsRenamed ? `Category saved — ${d.productsRenamed} products moved to "${d.category.name}"` : 'Category saved');
      } else {
        await api('/admin/categories', { method: 'POST', body });
        toast(`Category "${form.name.trim()}" added`);
      }
      invalidateCategories(); // product form and filters pick up the change
      reset();
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    if (c.productCount > 0) {
      toast(`"${c.name}" still has ${c.productCount} products. Move or delete them first.`);
      return;
    }
    if (!window.confirm(`Delete the category "${c.name}"?`)) return;
    try {
      await api(`/admin/categories/${c.id}`, { method: 'DELETE' });
      invalidateCategories();
      toast('Category deleted');
      if (editing === c.id) reset();
      await load();
    } catch (err) {
      toast(err.message);
    }
  };

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Categories {cats && <span className="title-count">({cats.length})</span>}</h1>
      </div>

      <form className="card category-form" onSubmit={save} noValidate>
        <h2 className="card-title">{editing ? 'Edit category' : 'Add a category'}</h2>
        <div className="row3">
          <div className="field">
            <label htmlFor="catName">Name</label>
            <input id="catName" value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Sarees" />
          </div>
          <div className="field">
            <label htmlFor="catOrder">Sort order</label>
            <input id="catOrder" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} placeholder="Last" />
          </div>
          <div className="field">
            <label htmlFor="catDesc">Description</label>
            <input id="catDesc" value={form.description} maxLength={300} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional" />
          </div>
        </div>
        <label className="filter-check">
          <input type="checkbox" checked={form.showInAccessories} onChange={(e) => setForm({ ...form, showInAccessories: e.target.checked })} />
          Show these products on the Accessories page
        </label>
        {editing && <p className="muted-text">Renaming a category also renames it on all of its products.</p>}
        <p className="form-error" role="alert">{formError}</p>
        <div className="admin-head-actions">
          <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add category'}</button>
          {editing && <button type="button" className="btn btn-outline" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {error && <p className="form-error">{error}</p>}
      {!cats ? <PageLoader /> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Category</th><th>Products</th><th>Accessories page</th><th /></tr></thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.id} className={editing === c.id ? 'row-editing' : ''}>
                  <td>{c.sortOrder}</td>
                  <td>
                    <strong>{c.name}</strong>
                    {c.description && <><br /><span className="muted-text">{c.description}</span></>}
                  </td>
                  <td>
                    {c.productCount > 0
                      ? <Link to={`/shop?category=${encodeURIComponent(c.name)}`} target="_blank" rel="noopener">{c.productCount}</Link>
                      : <span className="muted-text">0</span>}
                  </td>
                  <td>{c.showInAccessories ? 'Yes' : <span className="muted-text">No</span>}</td>
                  <td className="row-actions">
                    <button type="button" className="link-btn-inline" onClick={() => startEdit(c)}>Edit</button>
                    <button
                      type="button"
                      className={`text-danger${c.productCount > 0 ? ' is-muted' : ''}`}
                      onClick={() => remove(c)}
                      title={c.productCount ? 'Has products — move or delete them first' : undefined}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {cats.length === 0 && <tr><td colSpan={5} className="muted-text">No categories yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
