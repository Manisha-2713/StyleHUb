/* =========================================================
   styleHUb — products-data.js
   Central product catalog used ONLY by search.js to search
   across every category in one place. Include this BEFORE
   search.js on search.html.
   ========================================================= */

const allProducts = [
  // ----- Men -----
  { id: 101, name: 'Men\'s Oversized Hoodie', category: 'Men', rating: 4.8, price: 1499, oldPrice: 2499,
    img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=500&auto=format&fit=crop' },
  { id: 102, name: 'Classic Analog Watch', category: 'Men', rating: 4.5, price: 1799, oldPrice: 2499,
    img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=500&auto=format&fit=crop' },
  { id: 103, name: 'Casual Sneakers', category: 'Men', rating: 4.6, price: 1999, oldPrice: 3499,
    img: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?q=80&w=500&auto=format&fit=crop' },
  { id: 104, name: 'Travel Backpack', category: 'Men', rating: 4.7, price: 1499, oldPrice: 2499,
    img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=500&auto=format&fit=crop' },
  { id: 105, name: 'UV Protection Sunglasses', category: 'Men', rating: 4.6, price: 999, oldPrice: 1499,
    img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=500&auto=format&fit=crop' },
  { id: 106, name: 'Slim Fit Denim Jacket', category: 'Men', rating: 4.4, price: 2199, oldPrice: 2999,
    img: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=500&auto=format&fit=crop' },
  { id: 107, name: 'Cotton Formal Shirt', category: 'Men', rating: 4.3, price: 1199, oldPrice: 1799,
    img: 'https://images.unsplash.com/photo-1598961942613-ba897716405b?q=80&w=500&auto=format&fit=crop' },
  { id: 108, name: 'Slim Chino Trousers', category: 'Men', rating: 4.5, price: 1399, oldPrice: 1999,
    img: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=500&auto=format&fit=crop' },
  { id: 109, name: 'Leather Belt', category: 'Men', rating: 4.6, price: 699, oldPrice: 999,
    img: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?q=80&w=500&auto=format&fit=crop' },
  { id: 110, name: 'Graphic T-Shirt', category: 'Men', rating: 4.7, price: 599, oldPrice: 999,
    img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=500&auto=format&fit=crop' },
  { id: 111, name: 'Winter Puffer Jacket', category: 'Men', rating: 4.8, price: 2999, oldPrice: 4499,
    img: 'https://images.unsplash.com/photo-1544923246-77307dd654cb?q=80&w=500&auto=format&fit=crop' },
  { id: 112, name: 'Running Shoes', category: 'Men', rating: 4.5, price: 2299, oldPrice: 3199,
    img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=500&auto=format&fit=crop' },

  // ----- Women -----
  { id: 201, name: 'Women\'s Floral Dress', category: 'Women', rating: 4.7, price: 1299, oldPrice: 1999,
    img: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=500&auto=format&fit=crop' },
  { id: 202, name: 'High-Waist Denim Jeans', category: 'Women', rating: 4.6, price: 1599, oldPrice: 2299,
    img: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=500&auto=format&fit=crop' },
  { id: 203, name: 'Ethnic Printed Kurti', category: 'Women', rating: 4.5, price: 899, oldPrice: 1399,
    img: 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?q=80&w=500&auto=format&fit=crop' },
  { id: 204, name: 'Casual White Sneakers', category: 'Women', rating: 4.6, price: 1799, oldPrice: 2999,
    img: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=500&auto=format&fit=crop' },
  { id: 205, name: 'Oversized Knit Sweater', category: 'Women', rating: 4.7, price: 1699, oldPrice: 2399,
    img: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?q=80&w=500&auto=format&fit=crop' },
  { id: 206, name: 'Leather Tote Handbag', category: 'Women', rating: 4.8, price: 2199, oldPrice: 3199,
    img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=500&auto=format&fit=crop' },
  { id: 207, name: 'Formal Blazer', category: 'Women', rating: 4.4, price: 2499, oldPrice: 3499,
    img: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=500&auto=format&fit=crop' },
  { id: 208, name: 'Pleated Midi Skirt', category: 'Women', rating: 4.3, price: 1199, oldPrice: 1799,
    img: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?q=80&w=500&auto=format&fit=crop' },
  { id: 209, name: 'Gold Hoop Earrings', category: 'Women', rating: 4.7, price: 499, oldPrice: 799,
    img: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=500&auto=format&fit=crop' },
  { id: 210, name: 'Satin Night Gown', category: 'Women', rating: 4.5, price: 999, oldPrice: 1499,
    img: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?q=80&w=500&auto=format&fit=crop' },
  { id: 211, name: 'Winter Wool Coat', category: 'Women', rating: 4.8, price: 3299, oldPrice: 4999,
    img: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?q=80&w=500&auto=format&fit=crop' },
  { id: 212, name: 'Strappy Block Heels', category: 'Women', rating: 4.5, price: 1499, oldPrice: 2199,
    img: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=500&auto=format&fit=crop' },

  // ----- Accessories -----
  { id: 306, name: 'Silk Printed Scarf', category: 'Accessories', rating: 4.4, price: 599, oldPrice: 899,
    img: 'https://images.unsplash.com/photo-1601924638867-3ec2b4c2de4a?q=80&w=500&auto=format&fit=crop' },
  { id: 307, name: 'Minimalist Chain Necklace', category: 'Accessories', rating: 4.5, price: 449, oldPrice: 799,
    img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=500&auto=format&fit=crop' },
  { id: 308, name: 'Leather Wallet', category: 'Accessories', rating: 4.6, price: 899, oldPrice: 1299,
    img: 'https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=500&auto=format&fit=crop' },
  { id: 309, name: 'Wool Beanie Cap', category: 'Accessories', rating: 4.3, price: 399, oldPrice: 599,
    img: 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?q=80&w=500&auto=format&fit=crop' },
  { id: 310, name: 'Leather Crossbody Sling Bag', category: 'Accessories', rating: 4.5, price: 1399, oldPrice: 1999,
    img: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?q=80&w=500&auto=format&fit=crop' },
  { id: 311, name: 'Statement Hair Clips Set', category: 'Accessories', rating: 4.4, price: 299, oldPrice: 499,
    img: 'https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?q=80&w=500&auto=format&fit=crop' },
  { id: 312, name: 'Classic Aviator Sunglasses', category: 'Accessories', rating: 4.6, price: 1099, oldPrice: 1599,
    img: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?q=80&w=500&auto=format&fit=crop' }
];