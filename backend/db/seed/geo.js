export const categories = [
  { slug: 'beaches-coastal', name: 'Beaches & Coastal Escapes', tagline: 'Golden sand, warm surf and slow sunsets', icon: 'waves', image: '/images/destinations/unawatuna.webp', sort: 1 },
  { slug: 'mountains-hiking', name: 'Mountains & Hiking', tagline: 'Tea-clad ridges and cloud-forest trails', icon: 'mountain', image: '/images/destinations/ella.webp', sort: 2 },
  { slug: 'waterfalls', name: 'Waterfalls', tagline: 'Cascades falling through emerald hills', icon: 'droplets', image: '/images/destinations/diyaluma-falls.webp', sort: 3 },
  { slug: 'wildlife-safari', name: 'Wildlife & Safaris', tagline: 'Leopards, elephants and wild plains', icon: 'paw-print', image: '/images/destinations/yala.webp', sort: 4 },
  { slug: 'historical-cultural', name: 'Historical & Cultural Sites', tagline: 'Ancient cities, sacred temples and living heritage', icon: 'landmark', image: '/images/destinations/sigiriya.webp', sort: 5 },
  { slug: 'adventure-outdoor', name: 'Adventure & Outdoor Activities', tagline: 'Hikes, surf, trails and open-air thrills', icon: 'compass', image: '/images/destinations/knuckles-range.webp', sort: 6 },
  { slug: 'lakes-nature', name: 'Lakes & Nature', tagline: 'Still water, gardens and cool green air', icon: 'trees', image: '/images/destinations/nuwara-eliya.webp', sort: 7 },
  { slug: 'hidden-gems', name: 'Hidden Gems', tagline: 'Quiet corners beyond the guidebook', icon: 'gem', image: '/images/destinations/hiriketiya.webp', sort: 8 }
];

export const provinces = [
  { slug: 'western', name: 'Western' },
  { slug: 'central', name: 'Central' },
  { slug: 'southern', name: 'Southern' },
  { slug: 'northern', name: 'Northern' },
  { slug: 'eastern', name: 'Eastern' },
  { slug: 'north-western', name: 'North Western' },
  { slug: 'north-central', name: 'North Central' },
  { slug: 'uva', name: 'Uva' },
  { slug: 'sabaragamuwa', name: 'Sabaragamuwa' }
];

export const districts = [
  { slug: 'colombo', name: 'Colombo', province: 'western' },
  { slug: 'gampaha', name: 'Gampaha', province: 'western' },
  { slug: 'kalutara', name: 'Kalutara', province: 'western' },
  { slug: 'kandy', name: 'Kandy', province: 'central' },
  { slug: 'matale', name: 'Matale', province: 'central' },
  { slug: 'nuwara-eliya', name: 'Nuwara Eliya', province: 'central' },
  { slug: 'galle', name: 'Galle', province: 'southern' },
  { slug: 'matara', name: 'Matara', province: 'southern' },
  { slug: 'hambantota', name: 'Hambantota', province: 'southern' },
  { slug: 'jaffna', name: 'Jaffna', province: 'northern' },
  { slug: 'kilinochchi', name: 'Kilinochchi', province: 'northern' },
  { slug: 'mannar', name: 'Mannar', province: 'northern' },
  { slug: 'vavuniya', name: 'Vavuniya', province: 'northern' },
  { slug: 'mullaitivu', name: 'Mullaitivu', province: 'northern' },
  { slug: 'batticaloa', name: 'Batticaloa', province: 'eastern' },
  { slug: 'ampara', name: 'Ampara', province: 'eastern' },
  { slug: 'trincomalee', name: 'Trincomalee', province: 'eastern' },
  { slug: 'kurunegala', name: 'Kurunegala', province: 'north-western' },
  { slug: 'puttalam', name: 'Puttalam', province: 'north-western' },
  { slug: 'anuradhapura', name: 'Anuradhapura', province: 'north-central' },
  { slug: 'polonnaruwa', name: 'Polonnaruwa', province: 'north-central' },
  { slug: 'badulla', name: 'Badulla', province: 'uva' },
  { slug: 'monaragala', name: 'Monaragala', province: 'uva' },
  { slug: 'ratnapura', name: 'Ratnapura', province: 'sabaragamuwa' },
  { slug: 'kegalle', name: 'Kegalle', province: 'sabaragamuwa' }
];

// Every place uses a real, freely licensed photograph downloaded from Wikimedia.
// category, district, image are inserted into each destination by backend/db/seed/index.js.
