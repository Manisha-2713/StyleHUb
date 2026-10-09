/* =========================================================
   styleHUb — sale.js
   Sale page: renders discounted products with a discount %
   badge, highest discount first. Requires common.js first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const saleProducts = [
    { id: 501, name: 'Winter Puffer Jacket', rating: 4.8, price: 2999, oldPrice: 4499,
      img: 'https://images.unsplash.com/photo-1544923246-77307dd654cb?q=80&w=500&auto=format&fit=crop' },
    { id: 502, name: 'Casual Sneakers', rating: 4.6, price: 1999, oldPrice: 3499,
      img: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?q=80&w=500&auto=format&fit=crop' },
    { id: 503, name: 'Casual White Sneakers', rating: 4.6, price: 1799, oldPrice: 2999,
      img: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=500&auto=format&fit=crop' },
    { id: 504, name: 'Winter Wool Coat', rating: 4.8, price: 3299, oldPrice: 4999,
      img: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?q=80&w=500&auto=format&fit=crop' },
    { id: 505, name: 'UV Protection Sunglasses', rating: 4.6, price: 999, oldPrice: 1499,
      img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=500&auto=format&fit=crop' },
    { id: 506, name: 'Minimalist Chain Necklace', rating: 4.5, price: 449, oldPrice: 799,
      img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=500&auto=format&fit=crop' },
    { id: 507, name: 'Graphic T-Shirt', rating: 4.7, price: 599, oldPrice: 999,
      img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=500&auto=format&fit=crop' },
    { id: 508, name: 'Leather Belt', rating: 4.6, price: 699, oldPrice: 999,
      img: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?q=80&w=500&auto=format&fit=crop' }
  ];

  // Sort by biggest discount first
  saleProducts.sort((a, b) => {
    const discA = (a.oldPrice - a.price) / a.oldPrice;
    const discB = (b.oldPrice - b.price) / b.oldPrice;
    return discB - discA;
  });

  const saleProductGrid = document.getElementById('saleProductGrid');
  const resultCount = document.getElementById('resultCount');

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  function discountPercent(price, oldPrice) {
    return Math.round(((oldPrice - price) / oldPrice) * 100);
  }

  resultCount.textContent = `${saleProducts.length} deals`;

  saleProductGrid.innerHTML = saleProducts.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="product-media">
        <span class="product-badge sale">${discountPercent(p.price, p.oldPrice)}% OFF</span>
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

  saleProductGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const product = saleProducts.find(p => p.id === id);
    addToCart(product.name);
  });

});