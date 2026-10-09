/* =========================================================
   styleHUb — men.js
   Men's category page: renders every men's product.
   Requires common.js to be loaded first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const menProducts = [
    { id: 101, name: 'Men\'s Oversized Hoodie', badge: 'New', rating: 4.8, price: 1499, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=500&auto=format&fit=crop' },
    { id: 102, name: 'Classic Analog Watch', badge: '', rating: 4.5, price: 1799, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=500&auto=format&fit=crop' },
    { id: 103, name: 'Casual Sneakers', badge: 'Sale', rating: 4.6, price: 1999, oldPrice: 3499,
      img: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?q=80&w=500&auto=format&fit=crop' },
    { id: 104, name: 'Travel Backpack', badge: '', rating: 4.7, price: 1499, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=500&auto=format&fit=crop' },
    { id: 105, name: 'UV Protection Sunglasses', badge: '', rating: 4.6, price: 999, oldPrice: 1499,
      img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=500&auto=format&fit=crop' },
    { id: 106, name: 'Slim Fit Denim Jacket', badge: 'New', rating: 4.4, price: 2199, oldPrice: 2999,
      img: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=500&auto=format&fit=crop' },
    { id: 107, name: 'Cotton Formal Shirt', badge: '', rating: 4.3, price: 1199, oldPrice: 1799,
      img: 'https://images.unsplash.com/photo-1598961942613-ba897716405b?q=80&w=500&auto=format&fit=crop' },
    { id: 108, name: 'Slim Chino Trousers', badge: '', rating: 4.5, price: 1399, oldPrice: 1999,
      img: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=500&auto=format&fit=crop' },
    { id: 109, name: 'Leather Belt', badge: '', rating: 4.6, price: 699, oldPrice: 999,
      img: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?q=80&w=500&auto=format&fit=crop' },
    { id: 110, name: 'Graphic T-Shirt', badge: 'Best Seller', rating: 4.7, price: 599, oldPrice: 999,
      img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=500&auto=format&fit=crop' },
    { id: 111, name: 'Winter Puffer Jacket', badge: 'Sale', rating: 4.8, price: 2999, oldPrice: 4499,
      img: 'https://images.unsplash.com/photo-1544923246-77307dd654cb?q=80&w=500&auto=format&fit=crop' },
    { id: 112, name: 'Running Shoes', badge: '', rating: 4.5, price: 2299, oldPrice: 3199,
      img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=500&auto=format&fit=crop' }
  ];

  const menProductGrid = document.getElementById('menProductGrid');
  const resultCount = document.getElementById('resultCount');

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  resultCount.textContent = `${menProducts.length} products`;

  menProductGrid.innerHTML = menProducts.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="product-media">
        ${p.badge ? `<span class="product-badge ${p.badge === 'Sale' ? 'sale' : ''}">${p.badge}</span>` : ''}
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

  menProductGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const product = menProducts.find(p => p.id === id);
    addToCart(product.name);
  });

});