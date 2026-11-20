export const PRICE_BUCKETS = [
  { label: 'Under ₹500', min: '', max: '499' },
  { label: '₹500 – ₹999', min: '500', max: '999' },
  { label: '₹1,000 – ₹1,999', min: '1000', max: '1999' },
  { label: '₹2,000 – ₹2,999', min: '2000', max: '2999' },
  { label: '₹3,000 & above', min: '3000', max: '' },
];
export const DISCOUNTS = ['10', '20', '30', '40'];
export const RATINGS = ['4', '4.5'];

const listParam = (params, key) => (params.get(key) || '').split(',').filter(Boolean);

/**
 * Myntra-style filter panel. All state lives in the URL (?gender=&category=...),
 * so filters survive refresh and the back button works.
 */
export default function FilterSidebar({ params, setParam, toggleListParam, clearAll, facets, hideGender, open, onClose, total }) {
  const genders = listParam(params, 'gender');
  const categories = listParam(params, 'category');
  const sizes = listParam(params, 'size');
  const priceKey = `${params.get('minPrice') || ''}-${params.get('maxPrice') || ''}`;

  return (
    <>
      <div className={`filter-overlay${open ? ' open' : ''}`} onClick={onClose} />
      <aside className={`filters${open ? ' open' : ''}`} aria-label="Filters">
        <div className="filters-head">
          <h2>Filters</h2>
          <button type="button" className="filters-clear" onClick={clearAll}>Clear all</button>
        </div>

        <div className="filters-body">
          {!hideGender && facets.genders.length > 1 && (
            <fieldset className="filter-group">
              <legend>Gender</legend>
              {facets.genders.map((g) => (
                <label className="filter-check" key={g.value}>
                  <input type="checkbox" checked={genders.includes(g.value)} onChange={() => toggleListParam('gender', g.value)} />
                  <span>{g.value}</span><span className="filter-count">({g.count})</span>
                </label>
              ))}
            </fieldset>
          )}

          {facets.categories.length > 0 && (
            <fieldset className="filter-group">
              <legend>Category</legend>
              {facets.categories.map((c) => (
                <label className="filter-check" key={c.value}>
                  <input type="checkbox" checked={categories.includes(c.value)} onChange={() => toggleListParam('category', c.value)} />
                  <span>{c.value}</span><span className="filter-count">({c.count})</span>
                </label>
              ))}
            </fieldset>
          )}

          {facets.sizes.length > 0 && (
            <fieldset className="filter-group">
              <legend>Size</legend>
              <div className="filter-sizes">
                {facets.sizes.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={`size-chip small${sizes.includes(s) ? ' selected' : ''}`}
                    aria-pressed={sizes.includes(s)}
                    onClick={() => toggleListParam('size', s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="filter-group">
            <legend>Price</legend>
            {PRICE_BUCKETS.map((b) => {
              const key = `${b.min}-${b.max}`;
              return (
                <label className="filter-check" key={key}>
                  <input
                    type="radio"
                    name="price"
                    checked={priceKey === key}
                    onChange={() => setParam({ minPrice: b.min, maxPrice: b.max })}
                  />
                  <span>{b.label}</span>
                </label>
              );
            })}
          </fieldset>

          <fieldset className="filter-group">
            <legend>Discount</legend>
            {DISCOUNTS.map((d) => (
              <label className="filter-check" key={d}>
                <input type="radio" name="discount" checked={params.get('discount') === d} onChange={() => setParam({ discount: d })} />
                <span>{d}% and above</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="filter-group">
            <legend>Customer Rating</legend>
            {RATINGS.map((r) => (
              <label className="filter-check" key={r}>
                <input type="radio" name="rating" checked={params.get('rating') === r} onChange={() => setParam({ rating: r })} />
                <span>{r}★ &amp; above</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="filters-foot">
          <button type="button" className="btn btn-dark" onClick={onClose}>Show {total} result{total !== 1 ? 's' : ''}</button>
        </div>
      </aside>
    </>
  );
}
