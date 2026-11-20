import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, toQuery } from '../api.js';
import FilterSidebar, { PRICE_BUCKETS } from '../components/FilterSidebar.jsx';
import { FilterIcon } from '../components/Icons.jsx';
import { ProductGrid, ProductGridSkeleton } from '../components/ProductCard.jsx';
import { usePageTitle } from '../components/Layout.jsx';

// Text taken from the original men.html / women.html / ... pages
const PAGES = {
  men: { section: 'men', title: "Men's Collection", sub: 'Everyday essentials to statement pieces — all in one place.', grid: "All Men's Products", hideGender: true },
  women: { section: 'women', title: "Women's Collection", sub: 'Everyday wear to statement pieces — curated for you.', grid: "All Women's Products", hideGender: true },
  accessories: { section: 'accessories', title: 'Accessories', sub: 'Finish every outfit with the right details.', grid: 'All Accessories' },
  new: { section: 'new', title: 'New Arrivals', sub: 'Fresh drops, just landed this week.', grid: 'Just Landed', badgeMode: 'new', defaultSort: 'new' },
  sale: { section: 'sale', title: 'Season Sale', sub: "Up to 50% off across men's, women's & accessories — while stock lasts.", grid: 'All Deals', badgeMode: 'sale', defaultSort: 'discount' },
  shop: { section: '', title: 'All Products', sub: 'Everything in the styleHUb store, in one place.', grid: 'All Products' },
  search: { section: '', title: 'Search Results', grid: 'Results' },
};

const SORTS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'new', label: "What's New" },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Better Discount' },
  { value: 'rating', label: 'Customer Rating' },
];

const FILTER_KEYS = ['gender', 'category', 'size', 'minPrice', 'maxPrice', 'discount', 'rating'];
const LIMIT = 24;

export default function ProductList({ page }) {
  const cfg = PAGES[page];
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const q = (params.get('q') || '').trim();
  const sort = params.get('sort') || cfg.defaultSort || 'recommended';
  const pageNum = Math.max(Number(params.get('page')) || 1, 1);

  const categoryParam = params.get('category');
  const singleCategory = page === 'shop' && categoryParam && !categoryParam.includes(',') ? categoryParam : '';
  const isKids = page === 'shop' && params.get('gender') === 'Kids';
  const title = page === 'search'
    ? (q ? `Results for "${q}"` : 'Search')
    : singleCategory || (isKids ? 'Kids' : cfg.title);
  usePageTitle(page === 'search' ? 'Search Results' : title);

  const queryString = params.toString();
  useEffect(() => {
    if (page === 'search' && !q) {
      setData(null);
      setLoading(false);
      return undefined;
    }
    const ctrl = new AbortController();
    const query = { section: cfg.section, limit: LIMIT, sort, page: pageNum };
    if (q) query.q = q;
    FILTER_KEYS.forEach((k) => { if (params.get(k)) query[k] = params.get(k); });

    setLoading(true);
    setError('');
    api(`/products${toQuery(query)}`, { signal: ctrl.signal })
      .then(setData)
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, queryString]);

  // Update URL params; any filter change resets to page 1
  const setParam = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)));
    if (!('page' in changes)) next.delete('page');
    setParams(next, { replace: false });
  };

  const toggleListParam = (key, value) => {
    const list = (params.get(key) || '').split(',').filter(Boolean);
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    setParam({ [key]: next.join(',') });
  };

  const clearAll = () => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (params.get('sort')) next.set('sort', params.get('sort'));
    setParams(next);
  };

  const chips = useMemo(() => {
    const out = [];
    ['gender', 'category', 'size'].forEach((k) =>
      (params.get(k) || '').split(',').filter(Boolean).forEach((v) => out.push({ label: v, remove: () => toggleListParam(k, v) })));
    const bucket = PRICE_BUCKETS.find((b) => b.min === (params.get('minPrice') || '') && b.max === (params.get('maxPrice') || ''));
    if (params.get('minPrice') || params.get('maxPrice')) {
      out.push({ label: bucket ? bucket.label : 'Price', remove: () => setParam({ minPrice: '', maxPrice: '' }) });
    }
    if (params.get('discount')) out.push({ label: `${params.get('discount')}%+ off`, remove: () => setParam({ discount: '' }) });
    if (params.get('rating')) out.push({ label: `${params.get('rating')}★ & above`, remove: () => setParam({ rating: '' }) });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  const total = data?.total ?? 0;
  const facets = data?.facets || { genders: [], categories: [], sizes: [], price: { min: 0, max: 0 } };
  const noFilters = chips.length === 0;

  return (
    <>
      <section className="page-banner">
        <p className="breadcrumb">
          <Link to="/">Home</Link> <span>/</span>{' '}
          {page === 'shop' && (singleCategory || isKids) ? <><Link to="/shop">All Products</Link> <span>/</span> {title}</> : (page === 'search' ? 'Search' : cfg.title)}
        </p>
        <h1 className="page-title">{title}</h1>
        {page === 'search'
          ? <p className="page-sub">{q ? 'Showing matches across Men, Women and Accessories.' : 'Type something in the search box above to find products.'}</p>
          : <p className="page-sub">{cfg.sub}</p>}
      </section>

      {!(page === 'search' && !q) && (
        <section className="featured-section listing">
          <FilterSidebar
            params={params}
            setParam={setParam}
            toggleListParam={toggleListParam}
            clearAll={clearAll}
            facets={facets}
            hideGender={cfg.hideGender}
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            total={total}
          />

          <div className="listing-main">
            <div className="featured-header listing-toolbar">
              <div>
                <h2 className="featured-title">{cfg.grid}</h2>
                <p className="result-count" aria-live="polite">{loading && !data ? 'Loading…' : `${total} ${page === 'sale' ? 'deal' : 'product'}${total !== 1 ? 's' : ''}`}</p>
              </div>
              <div className="toolbar-actions">
                <button type="button" className="filter-toggle" onClick={() => setFiltersOpen(true)}>
                  <FilterIcon /> Filters{chips.length ? ` (${chips.length})` : ''}
                </button>
                <label className="sort-select">
                  <span>Sort by</span>
                  <select value={sort} onChange={(e) => setParam({ sort: e.target.value })}>
                    {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {chips.length > 0 && (
              <div className="filter-chips">
                {chips.map((c) => (
                  <button type="button" key={c.label} className="filter-chip" onClick={c.remove} aria-label={`Remove filter ${c.label}`}>
                    {c.label} <span aria-hidden="true">&times;</span>
                  </button>
                ))}
                <button type="button" className="filter-chip clear" onClick={clearAll}>Clear all</button>
              </div>
            )}

            {error && <p className="form-error">{error}</p>}
            {loading && !data && <ProductGridSkeleton count={8} />}
            {data && (
              <div className={loading ? 'is-loading' : ''}>
                <ProductGrid
                  products={data.products}
                  badgeMode={cfg.badgeMode}
                  empty={
                    <div className="no-results">
                      <p className="no-results-title">
                        {page === 'search' && noFilters ? `No products found for "${q}"` : isKids ? 'Kids collection coming soon' : 'No products match these filters'}
                      </p>
                      <p className="no-results-sub">
                        {noFilters ? 'Try a different keyword, or browse a category from the menu above.' : 'Try removing a filter to see more products.'}
                      </p>
                      {!noFilters && <button type="button" className="btn btn-dark" onClick={clearAll}>Clear filters</button>}
                    </div>
                  }
                />
                {data.pages > 1 && (
                  <nav className="pagination" aria-label="Pages">
                    <button type="button" disabled={pageNum <= 1} onClick={() => { setParam({ page: String(pageNum - 1) }); window.scrollTo(0, 0); }}>&larr; Prev</button>
                    <span>Page {pageNum} of {data.pages}</span>
                    <button type="button" disabled={pageNum >= data.pages} onClick={() => { setParam({ page: String(pageNum + 1) }); window.scrollTo(0, 0); }}>Next &rarr;</button>
                  </nav>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
