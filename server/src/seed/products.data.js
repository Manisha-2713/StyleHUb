/* =========================================================
   styleHUb product catalog — migrated from the old
   home.js / men.js / women.js / accessories.js /
   new-arrivales.js / sale.js / products-data.js files.
   Duplicates across pages were merged into one product;
   the page a product appeared on is kept as flags.
   ========================================================= */

const U = (id) => `https://images.unsplash.com/photo-${id}?q=80&w=800&auto=format&fit=crop`;

const CLOTH = ['S', 'M', 'L', 'XL', 'XXL'];
const WOMEN_CLOTH = ['XS', 'S', 'M', 'L', 'XL'];
const MEN_WAIST = ['28', '30', '32', '34', '36'];
const WOMEN_WAIST = ['26', '28', '30', '32', '34'];
const MEN_SHOES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const WOMEN_SHOES = ['UK 3', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'];
const FREE = ['Free Size'];

const raw = [
  // ----- Men -----
  { name: "Men's Oversized Hoodie", gender: 'Men', category: 'Topwear', sizes: CLOTH, badge: 'New', rating: 4.8, price: 1499, oldPrice: 2499, img: U('1556821840-3a63f95609a7'), isFeatured: true, isNewArrival: true,
    description: 'Relaxed oversized hoodie in soft brushed fleece with a roomy kangaroo pocket and ribbed cuffs.' },
  { name: 'Classic Analog Watch', gender: 'Men', category: 'Watches', sizes: FREE, rating: 4.5, price: 1799, oldPrice: 2499, img: U('1524805444758-089113d48a6d'), isFeatured: true,
    description: 'Timeless analog watch with a clean dial, stainless steel case and a comfortable leather strap.' },
  { name: 'Casual Sneakers', gender: 'Men', category: 'Footwear', sizes: MEN_SHOES, badge: 'Sale', rating: 4.6, price: 1999, oldPrice: 3499, img: U('1600185365483-26d7a4cc7519'), isFeatured: true, isOnSale: true,
    description: 'Everyday low-top sneakers with a cushioned insole and a durable rubber outsole.' },
  { name: 'Travel Backpack', gender: 'Men', category: 'Bags', sizes: FREE, rating: 4.7, price: 1499, oldPrice: 2499, img: U('1553062407-98eeb64c6a62'), isFeatured: true,
    description: 'Spacious water-resistant backpack with a padded laptop sleeve and multiple organiser pockets.' },
  { name: 'UV Protection Sunglasses', gender: 'Men', category: 'Eyewear', sizes: FREE, rating: 4.6, price: 999, oldPrice: 1499, img: U('1572635196237-14b3f281503f'), isFeatured: true, isOnSale: true,
    description: 'Lightweight sunglasses with UV400 protection lenses and a sturdy frame.' },
  { name: 'Slim Fit Denim Jacket', gender: 'Men', category: 'Topwear', sizes: CLOTH, badge: 'New', rating: 4.4, price: 2199, oldPrice: 2999, img: U('1551028719-00167b16eac5'), isNewArrival: true,
    description: 'Classic mid-wash denim jacket in a slim fit with button-flap chest pockets.' },
  { name: 'Cotton Formal Shirt', gender: 'Men', category: 'Topwear', sizes: CLOTH, rating: 4.3, price: 1199, oldPrice: 1799, img: U('1598961942613-ba897716405b'),
    description: 'Crisp 100% cotton formal shirt with a regular collar, ideal for office and occasions.' },
  { name: 'Slim Chino Trousers', gender: 'Men', category: 'Bottomwear', sizes: MEN_WAIST, rating: 4.5, price: 1399, oldPrice: 1999, img: U('1473966968600-fa801b869a1a'),
    description: 'Stretch cotton chinos with a tapered slim fit that work for both work and weekends.' },
  { name: 'Leather Belt', gender: 'Men', category: 'Accessories', sizes: FREE, rating: 4.6, price: 699, oldPrice: 999, img: U('1624222247344-550fb60583dc'), isOnSale: true,
    description: 'Genuine leather belt with a polished metal buckle.' },
  { name: 'Graphic T-Shirt', gender: 'Men', category: 'Topwear', sizes: CLOTH, badge: 'Best Seller', rating: 4.7, price: 599, oldPrice: 999, img: U('1521572163474-6864f9cf17ab'), isOnSale: true,
    description: 'Soft cotton crew-neck tee with a bold graphic print.' },
  { name: 'Winter Puffer Jacket', gender: 'Men', category: 'Winter Wear', sizes: CLOTH, badge: 'Sale', rating: 4.8, price: 2999, oldPrice: 4499, img: U('1544923246-77307dd654cb'), isOnSale: true,
    description: 'Warm quilted puffer jacket with a high collar and zip pockets for chilly days.' },
  { name: 'Running Shoes', gender: 'Men', category: 'Footwear', sizes: MEN_SHOES, rating: 4.5, price: 2299, oldPrice: 3199, img: U('1542291026-7eec264c27ff'), isNewArrival: true,
    description: 'Breathable mesh running shoes with responsive cushioning for daily runs.' },

  // ----- Women -----
  { name: "Women's Floral Dress", gender: 'Women', category: 'Dresses', sizes: WOMEN_CLOTH, badge: 'Best Seller', rating: 4.7, price: 1299, oldPrice: 1999, img: U('1595777457583-95e059d581b8'), isFeatured: true,
    description: 'Flowy floral print dress with a flattering waist and a breezy flared hem.' },
  { name: 'High-Waist Denim Jeans', gender: 'Women', category: 'Bottomwear', sizes: WOMEN_WAIST, badge: 'New', rating: 4.6, price: 1599, oldPrice: 2299, img: U('1541099649105-f69ad21f3246'), isNewArrival: true,
    description: 'High-rise stretch denim jeans with a sculpting fit and classic five-pocket styling.' },
  { name: 'Ethnic Printed Kurti', gender: 'Women', category: 'Ethnic Wear', sizes: WOMEN_CLOTH, rating: 4.5, price: 899, oldPrice: 1399,
    img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT6_22ZWvO5WJASSTJy1bR7kKI6Cz5MkmMIZ83SztPe1g&s=10',
    description: 'Comfortable cotton kurti with a traditional print, perfect for daily and festive wear.' },
  { name: 'Casual White Sneakers', gender: 'Women', category: 'Footwear', sizes: WOMEN_SHOES, badge: 'Sale', rating: 4.6, price: 1799, oldPrice: 2999, img: U('1595950653106-6c9ebd614d3a'), isOnSale: true,
    description: 'Minimal white sneakers that pair with everything, with a padded collar for comfort.' },
  { name: 'Oversized Knit Sweater', gender: 'Women', category: 'Winter Wear', sizes: WOMEN_CLOTH, rating: 4.7, price: 1699, oldPrice: 2399, img: U('1434389677669-e08b4cac3105'),
    description: 'Cosy chunky-knit sweater with dropped shoulders and a relaxed silhouette.' },
  { name: 'Leather Tote Handbag', gender: 'Women', category: 'Bags', sizes: FREE, badge: 'New', rating: 4.8, price: 2199, oldPrice: 3199, img: U('1584917865442-de89df76afd3'), isNewArrival: true,
    description: 'Structured faux-leather tote with a roomy interior and an inner zip pocket.' },
  { name: 'Formal Blazer', gender: 'Women', category: 'Topwear', sizes: WOMEN_CLOTH, rating: 4.4, price: 2499, oldPrice: 3499, img: U('1591047139829-d91aecb6caea'),
    description: 'Tailored single-breasted blazer that sharpens any work look.' },
  { name: 'Pleated Midi Skirt', gender: 'Women', category: 'Bottomwear', sizes: WOMEN_CLOTH, rating: 4.3, price: 1199, oldPrice: 1799, img: U('1583496661160-fb5886a0aaaa'),
    description: 'Elegant pleated midi skirt with an elasticated waistband.' },
  { name: 'Gold Hoop Earrings', gender: 'Women', category: 'Jewellery', sizes: FREE, badge: 'Best Seller', rating: 4.7, price: 499, oldPrice: 799, img: U('1535632066927-ab7c9ab60908'),
    description: 'Lightweight gold-tone hoop earrings for everyday shine.' },
  { name: 'Satin Night Gown', gender: 'Women', category: 'Nightwear', sizes: WOMEN_CLOTH, rating: 4.5, price: 999, oldPrice: 1499, img: U('1566174053879-31528523f8ae'), isNewArrival: true,
    description: 'Silky satin night gown with adjustable straps for a comfortable night.' },
  { name: 'Winter Wool Coat', gender: 'Women', category: 'Winter Wear', sizes: WOMEN_CLOTH, badge: 'Sale', rating: 4.8, price: 3299, oldPrice: 4999, img: U('1539533018447-63fcce2678e3'), isOnSale: true,
    description: 'Long wool-blend coat with notch lapels and a belted waist.' },
  { name: 'Strappy Block Heels', gender: 'Women', category: 'Footwear', sizes: WOMEN_SHOES, rating: 4.5, price: 1499, oldPrice: 2199, img: U('1543163521-1bf539c55dd2'),
    description: 'Strappy sandals on a stable block heel — dressy yet easy to walk in.' },

  // ----- Accessories -----
  { name: 'Silk Printed Scarf', gender: 'Women', category: 'Accessories', sizes: FREE, rating: 4.4, price: 599, oldPrice: 899,
    img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQCzlF_jOf8W1dxThJXcXyLtAUxaRt5UErAoQA96v69Rg&s=10',
    description: 'Soft silk-feel scarf with an all-over print that adds colour to any outfit.' },
  { name: 'Minimalist Chain Necklace', gender: 'Women', category: 'Jewellery', sizes: FREE, badge: 'Sale', rating: 4.5, price: 449, oldPrice: 799, img: U('1599643478518-a784e5dc4c8f'), isOnSale: true,
    description: 'Dainty chain necklace with a minimal pendant, made for layering.' },
  { name: 'Leather Wallet', gender: 'Men', category: 'Accessories', sizes: FREE, rating: 4.6, price: 899, oldPrice: 1299, img: U('1627123424574-724758594e93'),
    description: 'Slim bi-fold leather wallet with card slots and a note compartment.' },
  { name: 'Wool Beanie Cap', gender: 'Unisex', category: 'Accessories', sizes: FREE, badge: 'New', rating: 4.3, price: 399, oldPrice: 599, img: U('1576871337622-98d48d1cf531'), isNewArrival: true,
    description: 'Warm ribbed wool-blend beanie with a fold-over cuff.' },
  { name: 'Leather Crossbody Sling Bag', gender: 'Women', category: 'Bags', sizes: FREE, rating: 4.5, price: 1399, oldPrice: 1999, img: U('1591561954557-26941169b49e'),
    description: 'Compact crossbody sling bag with an adjustable strap and zip closure.' },
  { name: 'Statement Hair Clips Set', gender: 'Women', category: 'Accessories', sizes: FREE, rating: 4.4, price: 299, oldPrice: 499, img: U('1588444837495-c6cfeb53f32d'),
    description: 'Set of statement hair clips in assorted finishes.' },
  { name: 'Classic Aviator Sunglasses', gender: 'Unisex', category: 'Eyewear', sizes: FREE, badge: 'Best Seller', rating: 4.6, price: 1099, oldPrice: 1599, img: U('1511499767150-a48a237f0083'),
    description: 'Iconic aviator sunglasses with a thin metal frame and tinted lenses.' },

  // ----- New Arrivals only -----
  { name: 'Minimalist Analog Watch', gender: 'Unisex', category: 'Watches', sizes: FREE, badge: 'New', rating: 4.6, price: 1999, oldPrice: 2799, img: U('1524805444758-089113d48a6d'), isNewArrival: true,
    description: 'Sleek minimalist watch with a slim case and an uncluttered dial.' },
];

// Deterministic stock so seeding gives the same data every time
export const productSeed = raw.map((p, i) => {
  const { img, sizes, ...rest } = p;
  return {
    badge: '',
    isFeatured: false,
    isNewArrival: false,
    isOnSale: false,
    ...rest,
    images: [img],
    sizes: sizes.map((label, j) => ({ label, stock: 5 + ((i * 7 + j * 3) % 16) })),
  };
});
