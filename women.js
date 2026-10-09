/* =========================================================
   styleHUb — women.js
   Women's category page: renders every women's product.
   Requires common.js to be loaded first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const womenProducts = [
    { id: 201, name: 'Women\'s Floral Dress', badge: 'Best Seller', rating: 4.7, price: 1299, oldPrice: 1999,
      img: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=500&auto=format&fit=crop' },
    { id: 202, name: 'High-Waist Denim Jeans', badge: 'New', rating: 4.6, price: 1599, oldPrice: 2299,
      img: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=500&auto=format&fit=crop' },
    { id: 203, name: 'Ethnic Printed Kurti', badge: '', rating: 4.5, price: 899, oldPrice: 1399,
      img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT6_22ZWvO5WJASSTJy1bR7kKI6Cz5MkmMIZ83SztPe1g&s=10' },
    { id: 204, name: 'Casual White Sneakers', badge: 'Sale', rating: 4.6, price: 1799, oldPrice: 2999,
      img: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=500&auto=format&fit=crop' },
    { id: 205, name: 'Oversized Knit Sweater', badge: '', rating: 4.7, price: 1699, oldPrice: 2399,
      img: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?q=80&w=500&auto=format&fit=crop' },
    { id: 206, name: 'Leather Tote Handbag', badge: 'New', rating: 4.8, price: 2199, oldPrice: 3199,
      img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=500&auto=format&fit=crop' },
    { id: 207, name: 'Formal Blazer', badge: '', rating: 4.4, price: 2499, oldPrice: 3499,
      img: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=500&auto=format&fit=crop' },
    { id: 208, name: 'Pleated Midi Skirt', badge: '', rating: 4.3, price: 1199, oldPrice: 1799,
      img: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?q=80&w=500&auto=format&fit=crop' },
    { id: 209, name: 'Gold Hoop Earrings', badge: 'Best Seller', rating: 4.7, price: 499, oldPrice: 799,
      img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=500&auto=format&fit=crop' },
    { id: 210, name: 'Satin Night Gown', badge: '', rating: 4.5, price: 999, oldPrice: 1499,
      img: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?q=80&w=500&auto=format&fit=crop' },
    { id: 211, name: 'Winter Wool Coat', badge: 'Sale', rating: 4.8, price: 3299, oldPrice: 4999,
      img: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?q=80&w=500&auto=format&fit=crop' },
    { id: 212, name: 'Strappy Block Heels', badge: '', rating: 4.5, price: 1499, oldPrice: 2199,
      img: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=500&auto=format&fit=crop' }
  ];

  const womenProductGrid = document.getElementById('womenProductGrid');
  const resultCount = document.getElementById('resultCount');

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  resultCount.textContent = `${womenProducts.length} products`;

  womenProductGrid.innerHTML = womenProducts.map(p => `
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

  womenProductGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const product = womenProducts.find(p => p.id === id);
    addToCart(product.name);
  });

});