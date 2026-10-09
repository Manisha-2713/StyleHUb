/* =========================================================
   styleHUb — new-arrivals.js
   New Arrivals page: renders all "New" tagged products
   across every category. Requires common.js first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const newArrivals = [
    { id: 401, name: 'Men\'s Oversized Hoodie', badge: 'New', rating: 4.8, price: 1499, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=500&auto=format&fit=crop' },
    { id: 402, name: 'Slim Fit Denim Jacket', badge: 'New', rating: 4.4, price: 2199, oldPrice: 2999,
      img: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=500&auto=format&fit=crop' },
    { id: 403, name: 'High-Waist Denim Jeans', badge: 'New', rating: 4.6, price: 1599, oldPrice: 2299,
      img: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=500&auto=format&fit=crop' },
    { id: 404, name: 'Leather Tote Handbag', badge: 'New', rating: 4.8, price: 2199, oldPrice: 3199,
      img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=500&auto=format&fit=crop' },
    { id: 405, name: 'Wool Beanie Cap', badge: 'New', rating: 4.3, price: 399, oldPrice: 599,
      img: 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?q=80&w=500&auto=format&fit=crop' },
    { id: 406, name: 'Running Shoes', badge: 'New', rating: 4.5, price: 2299, oldPrice: 3199,
      img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=500&auto=format&fit=crop' },
    { id: 407, name: 'Satin Night Gown', badge: 'New', rating: 4.5, price: 999, oldPrice: 1499,
      img: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?q=80&w=500&auto=format&fit=crop' },
    { id: 408, name: 'Minimalist Analog Watch', badge: 'New', rating: 4.6, price: 1999, oldPrice: 2799,
      img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=500&auto=format&fit=crop' }
  ];

  const newArrivalsProductGrid = document.getElementById('newArrivalsProductGrid');
  const resultCount = document.getElementById('resultCount');

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  resultCount.textContent = `${newArrivals.length} products`;

  newArrivalsProductGrid.innerHTML = newArrivals.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="product-media">
        <span class="product-badge">${p.badge}</span>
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

  newArrivalsProductGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const product = newArrivals.find(p => p.id === id);
    addToCart(product.name);
  });

});