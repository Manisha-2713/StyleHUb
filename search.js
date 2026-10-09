/* =========================================================
   styleHUb — search.js
   Reads ?q= from the URL, filters allProducts (from
   products-data.js) by name/category match, and renders
   the results. Requires common.js + products-data.js first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').trim();

  const searchTitle = document.getElementById('searchTitle');
  const searchSub = document.getElementById('searchSub');
  const resultCount = document.getElementById('resultCount');
  const searchProductGrid = document.getElementById('searchProductGrid');
  const searchInput = document.getElementById('searchInput');

  // Pre-fill the search box with the current query
  if (searchInput) searchInput.value = query;

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  function renderResults(results) {
    if (results.length === 0) {
      searchProductGrid.innerHTML = `
        <div class="no-results">
          <p class="no-results-title">No products found${query ? ` for "${query}"` : ''}</p>
          <p class="no-results-sub">Try a different keyword, or browse a category from the menu above.</p>
        </div>
      `;
      return;
    }

    searchProductGrid.innerHTML = results.map(p => `
      <div class="product-card" data-id="${p.id}">
        <div class="product-media">
          <img src="${p.img}" alt="${p.name}" loading="lazy">
        </div>
        <div class="product-info">
          <p class="product-name">${p.name}</p>
          <p class="product-rating"><span class="stars">${buildStars(p.rating)}</span> (${p.rating})</p>
          <div class="product-footer">
            <div class="product-price">
              <span class="price-now">${formatRupee(p.price)}</span>
              <span class="price-old">${formatRupee(p.oldPrice)}</span>
            </div>
            <button class="add-cart-btn" aria-label="Add ${p.name} to cart" data-id="${p.id}">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M3 4h2l2.4 12.4a2 2 0 002 1.6h8.2a2 2 0 002-1.6L21 8H6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="21" r="1.3" fill="currentColor"/><circle cx="18" cy="21" r="1.3" fill="currentColor"/></svg>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    searchProductGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.add-cart-btn');
      if (!btn) return;
      const id = Number(btn.dataset.id);
      const product = results.find(p => p.id === id);
      addToCart(product.name);
    });
  }

  if (!query) {
    searchTitle.textContent = 'Search';
    searchSub.textContent = 'Type something in the search box above to find products.';
    resultCount.textContent = '';
    searchProductGrid.innerHTML = '';
    return;
  }

  const lowerQuery = query.toLowerCase();
  const results = allProducts.filter(p =>
    p.name.toLowerCase().includes(lowerQuery) ||
    p.category.toLowerCase().includes(lowerQuery)
  );

  searchTitle.textContent = `Results for "${query}"`;
  searchSub.textContent = `Showing matches across Men, Women, and Accessories.`;
  resultCount.textContent = `${results.length} result${results.length !== 1 ? 's' : ''}`;

  renderResults(results);

});