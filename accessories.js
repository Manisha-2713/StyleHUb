/* =========================================================
   styleHUb — accessories.js
   Accessories category page: renders every accessory.
   Requires common.js to be loaded first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const accessoriesProducts = [
    { id: 301, name: 'Classic Analog Watch', badge: '', rating: 4.5, price: 1799, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=500&auto=format&fit=crop' },
    { id: 302, name: 'UV Protection Sunglasses', badge: '', rating: 4.6, price: 999, oldPrice: 1499,
      img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=500&auto=format&fit=crop' },
    { id: 303, name: 'Leather Tote Handbag', badge: 'New', rating: 4.8, price: 2199, oldPrice: 3199,
      img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=500&auto=format&fit=crop' },
    { id: 304, name: 'Gold Hoop Earrings', badge: 'Best Seller', rating: 4.7, price: 499, oldPrice: 799,
      img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=500&auto=format&fit=crop' },
    { id: 305, name: 'Leather Belt', badge: '', rating: 4.6, price: 699, oldPrice: 999,
      img: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?q=80&w=500&auto=format&fit=crop' },
    { id: 306, name: 'Silk Printed Scarf', badge: '', rating: 4.4, price: 599, oldPrice: 899,
      img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQCzlF_jOf8W1dxThJXcXyLtAUxaRt5UErAoQA96v69Rg&s=10' },
    { id: 307, name: 'Minimalist Chain Necklace', badge: 'Sale', rating: 4.5, price: 449, oldPrice: 799,
      img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=500&auto=format&fit=crop' },
    { id: 308, name: 'Leather Wallet', badge: '', rating: 4.6, price: 899, oldPrice: 1299,
      img: 'https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=500&auto=format&fit=crop' },
    { id: 309, name: 'Wool Beanie Cap', badge: 'New', rating: 4.3, price: 399, oldPrice: 599,
      img: 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?q=80&w=500&auto=format&fit=crop' },
    { id: 310, name: 'Leather Crossbody Sling Bag', badge: '', rating: 4.5, price: 1399, oldPrice: 1999,
      img: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?q=80&w=500&auto=format&fit=crop' },
    { id: 311, name: 'Statement Hair Clips Set', badge: '', rating: 4.4, price: 299, oldPrice: 499,
      img: 'https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?q=80&w=500&auto=format&fit=crop' },
    { id: 312, name: 'Classic Aviator Sunglasses', badge: 'Best Seller', rating: 4.6, price: 1099, oldPrice: 1599,
      img: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?q=80&w=500&auto=format&fit=crop' }
  ];

  const accessoriesProductGrid = document.getElementById('accessoriesProductGrid');
  const resultCount = document.getElementById('resultCount');

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  resultCount.textContent = `${accessoriesProducts.length} products`;

  accessoriesProductGrid.innerHTML = accessoriesProducts.map(p => `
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

  accessoriesProductGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const product = accessoriesProducts.find(p => p.id === id);
    addToCart(product.name);
  });

});