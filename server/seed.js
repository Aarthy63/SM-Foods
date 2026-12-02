import { hashPassword } from './auth.js'

const categories = [
  {
    id: 'fried-rice-noodles',
    name: 'Fried Rice & Noodles',
    tagline: 'Wok-tossed, smoky and generous.',
    image: '/images/fried-rice.jpg',
    order: 1,
    icon: '🍜',
  },
  {
    id: 'indian-breads',
    name: 'Indian Breads',
    tagline: 'Straight from the tandoor, brushed with butter.',
    image: '/images/breads.jpg',
    order: 2,
    icon: '🫓',
  },
  {
    id: 'north-indian-gravy',
    name: 'North Indian Gravy',
    tagline: 'Slow-simmered masalas and rich gravies.',
    image: '/images/gravy.jpg',
    order: 3,
    icon: '🍛',
  },
  {
    id: 'grill-tandoori-bbq',
    name: 'Grill · Tandoori · BBQ',
    tagline: 'Charred over live fire, served with chutney.',
    image: '/images/tandoori.jpg',
    order: 4,
    icon: '🍗',
  },
]

const hash = (value) => {
  let h = 7
  for (const char of String(value)) h = (h * 31 + char.charCodeAt(0)) % 100003
  return h
}

const slugOf = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const dishImage = (name) => `/images/dishes/${slugOf(name)}.svg`

const sizeSets = {
  'fried-rice-noodles': [
    { label: 'Regular', delta: 0 },
    { label: 'Large', delta: 60 },
  ],
  'north-indian-gravy': [
    { label: 'Half', delta: -50 },
    { label: 'Full', delta: 0 },
  ],
}

let sequence = 0
const dish = (name, categoryId, price, veg, description) => {
  const seed = hash(name)
  return {
    id: slugOf(name),
    name,
    categoryId,
    price,
    veg,
    description,
    image: dishImage(name),
    available: true,
    featured: false,
    order: ++sequence,
    rating: Math.round((4 + (seed % 10) / 10) * 10) / 10,
    reviews: 24 + (seed % 180),
    discount: [0, 0, 10, 15][seed % 4],
    tags: [seed % 5 === 0 ? 'bestseller' : seed % 3 === 0 ? 'recommended' : seed % 7 === 0 ? 'new' : '', seed % 9 === 0 ? 'special' : ''].filter(Boolean),
    spice: seed % 3,
    sizes: sizeSets[categoryId] || [],
    prepTime: 12 + (seed % 14),
    calories: 180 + (seed % 420),
  }
}

const products = [
  dish('Veg Fried Rice or Noodles', 'fried-rice-noodles', 129, true, 'Long-grain rice or hakka noodles tossed with garden vegetables and soy.'),
  dish('Paneer Fried Rice or Noodles', 'fried-rice-noodles', 149, true, 'Cubes of fresh paneer, spring onion and a whisper of garlic.'),
  dish('Mushroom Fried Rice or Noodles', 'fried-rice-noodles', 149, true, 'Button mushrooms seared in the wok for a deep savoury note.'),
  dish('Gobi Fried Rice or Noodles', 'fried-rice-noodles', 149, true, 'Crisp cauliflower florets, chilli and coriander stem.'),
  dish('Egg Fried Rice or Noodles', 'fried-rice-noodles', 159, false, 'Classic egg fried rice with soft scrambled egg ribbons.'),
  dish('Chicken Fried Rice or Noodles', 'fried-rice-noodles', 179, false, 'Shredded chicken, high-heat wok toss and toasted pepper.'),
  dish('Veg Mix Fried Rice or Noodles', 'fried-rice-noodles', 169, true, 'Our house mix — extra vegetables, extra crunch.'),

  dish('Tandoori Roti', 'indian-breads', 30, true, 'Whole-wheat roti slapped onto the clay tandoor.'),
  dish('Butter Roti', 'indian-breads', 35, true, 'Tandoori roti finished with a generous brush of butter.'),
  dish('Plain Naan', 'indian-breads', 45, true, 'Soft, pillowed naan with a blistered top.'),
  dish('Butter Naan', 'indian-breads', 55, true, 'Classic naan, glossed with melted butter.'),
  dish('Garlic Naan', 'indian-breads', 65, true, 'Fresh garlic and coriander pressed into the dough.'),
  dish('Cheese Garlic Naan', 'indian-breads', 89, true, 'Molten cheese inside, garlic butter on top.'),
  dish('Kulcha', 'indian-breads', 55, true, 'Leavened kulcha with a flaky, golden crust.'),
  dish('Butter Kulcha', 'indian-breads', 89, true, 'Kulcha split and buttered till it shines.'),
  dish('Paneer Kulcha', 'indian-breads', 99, true, 'Stuffed with spiced paneer and green chilli.'),

  dish('Paneer Butter Masala', 'north-indian-gravy', 199, true, 'Tomato-cashew gravy, tomato sweetness and a swirl of cream.'),
  dish('Shahi Paneer', 'north-indian-gravy', 209, true, 'Royal Mughlai gravy with cashew, cream and cardamom.'),
  dish('Palak Paneer', 'north-indian-gravy', 209, true, 'Silky spinach purée with soft paneer cubes.'),
  dish('Paneer Tikka Masala', 'north-indian-gravy', 219, true, 'Charred paneer tikka simmered in a smoky masala.'),
  dish('Kadai Paneer', 'north-indian-gravy', 219, true, 'Paneer, peppers and onion in a coarse kadai masala.'),
  dish('Mushroom Masala', 'north-indian-gravy', 199, true, 'Mushrooms in an onion-tomato masala with kasuri methi.'),
  dish('Butter Chicken Masala', 'north-indian-gravy', 229, false, 'Tandoori chicken folded into a velvety tomato butter gravy.'),
  dish('Chicken Tikka Masala', 'north-indian-gravy', 249, false, 'Smoked chicken tikka, tomato masala and fresh cream.'),
  dish('Kadai Chicken', 'north-indian-gravy', 269, false, 'Chicken cooked with peppers, onion and crushed spices.'),
  dish('Chicken Masala', 'north-indian-gravy', 229, false, 'Home-style chicken curry with a thick, spicy gravy.'),
  dish('Prawn Masala', 'north-indian-gravy', 299, false, 'Plump prawns in a coastal-style masala.'),
  dish('Fish Masala', 'north-indian-gravy', 299, false, 'Fish fillets simmered gently in a tangy masala.'),
  dish('Kadai Prawn', 'north-indian-gravy', 299, false, 'Prawns tossed with capsicum and onion in kadai masala.'),
  dish('Kadai Fish', 'north-indian-gravy', 299, false, 'Fish in a thick kadai gravy with toasted coriander.'),

  dish('Grill Full', 'grill-tandoori-bbq', 500, false, 'A whole chicken grilled over charcoal, lemon and chutney.'),
  dish('Grill Half', 'grill-tandoori-bbq', 250, false, 'Half a charcoal-grilled chicken with mint chutney.'),
  dish('Tandoori Full', 'grill-tandoori-bbq', 500, false, 'Whole tandoori chicken with a smoky, blistered crust.'),
  dish('Tandoori Half', 'grill-tandoori-bbq', 250, false, 'Half tandoori chicken, yoghurt marinade, onion rings.'),
  dish('Tandoori Quarter', 'grill-tandoori-bbq', 130, false, 'A quarter portion — perfect for one.'),
  dish('BBQ Full', 'grill-tandoori-bbq', 560, false, 'Whole chicken in a sticky, smoky barbecue glaze.'),
  dish('BBQ Half', 'grill-tandoori-bbq', 280, false, 'Half chicken, barbecue glaze, charred lemon.'),
  dish('BBQ Quarter', 'grill-tandoori-bbq', 140, false, 'Quarter BBQ chicken with extra glaze.'),
]

const addons = [
  { id: 'extra-raita', label: 'Extra raita', price: 30 },
  { id: 'extra-gravy', label: 'Extra gravy', price: 40 },
  { id: 'green-salad', label: 'Green salad', price: 25 },
  { id: 'extra-butter', label: 'Extra butter', price: 15 },
  { id: 'add-cheese', label: 'Add cheese', price: 35 },
  { id: 'mint-chutney', label: 'Mint chutney', price: 20 },
]

const coupons = [
  { code: 'WELCOME50', type: 'percent', value: 50, maxDiscount: 150, minOrder: 299, active: true, expiresAt: '2027-12-31', description: '50% off your first order, up to ₹150' },
  { code: 'SM100', type: 'flat', value: 100, maxDiscount: 100, minOrder: 599, active: true, expiresAt: '2027-12-31', description: 'Flat ₹100 off orders above ₹599' },
  { code: 'FEAST20', type: 'percent', value: 20, maxDiscount: 200, minOrder: 399, active: true, expiresAt: '2027-12-31', description: '20% off the feast, up to ₹200' },
  { code: 'BIRYANI10', type: 'percent', value: 10, maxDiscount: 120, minOrder: 249, active: true, expiresAt: '2027-06-30', description: '10% off, up to ₹120' },
]

const outlets = [
  {
    id: 'jubilee-hills',
    name: 'SM Foods — Jubilee Hills',
    area: 'Jubilee Hills',
    image: '/images/hero.jpg',
    rating: 4.7,
    reviews: 821,
    deliveryTime: '25–30 min',
    deliveryFee: 40,
    cuisines: ['North Indian', 'Tandoori', 'Chinese'],
    offer: 'Flat ₹100 off above ₹599',
    open: true,
    address: 'Road No. 36, Jubilee Hills, Hyderabad',
    phone: '+91 90000 00001',
    hours: '11:00 AM – 11:30 PM',
  },
  {
    id: 'gachibowli',
    name: 'SM Foods — Gachibowli',
    area: 'Gachibowli',
    image: '/images/tandoori.jpg',
    rating: 4.5,
    reviews: 612,
    deliveryTime: '30–35 min',
    deliveryFee: 35,
    cuisines: ['Tandoori', 'BBQ', 'North Indian'],
    offer: '20% off with FEAST20',
    open: true,
    address: 'Plot 12, DLF Cyber City, Gachibowli',
    phone: '+91 90000 00002',
    hours: '11:00 AM – 11:00 PM',
  },
  {
    id: 'madhapur',
    name: 'SM Foods — Madhapur',
    area: 'Madhapur',
    image: '/images/gravy.jpg',
    rating: 4.6,
    reviews: 934,
    deliveryTime: '20–25 min',
    deliveryFee: 45,
    cuisines: ['North Indian', 'Chinese', 'Breads'],
    offer: 'Free delivery above ₹499',
    open: true,
    address: 'Ayyappa Society, Madhapur, Hyderabad',
    phone: '+91 90000 00003',
    hours: '11:30 AM – 12:00 AM',
  },
  {
    id: 'banjara-hills',
    name: 'SM Foods — Banjara Hills',
    area: 'Banjara Hills',
    image: '/images/breads.jpg',
    rating: 4.4,
    reviews: 388,
    deliveryTime: '35–40 min',
    deliveryFee: 30,
    cuisines: ['Breads', 'Grill', 'Desserts'],
    offer: 'Flat ₹100 off above ₹599',
    open: false,
    address: 'Road No. 12, Banjara Hills, Hyderabad',
    phone: '+91 90000 00004',
    hours: '12:00 PM – 11:00 PM',
  },
]

const partners = [
  { id: 'ravi-kumar', name: 'Ravi Kumar', email: 'ravi@smfoods.in', password: 'rider@2026', phone: '+91 90000 11111', vehicle: 'Bike · TS09 AB 1234', rating: 4.8, status: 'available' },
  { id: 'anil-reddy', name: 'Anil Reddy', email: 'anil@smfoods.in', password: 'rider@2026', phone: '+91 90000 22222', vehicle: 'Scooter · TS10 CD 5678', rating: 4.6, status: 'available' },
  { id: 'suresh-babu', name: 'Suresh Babu', email: 'suresh@smfoods.in', password: 'rider@2026', phone: '+91 90000 33333', vehicle: 'Bike · TS11 EF 9012', rating: 4.7, status: 'off' },
]

const testimonials = [
  { id: 't1', name: 'Sneha R.', rating: 5, text: 'The butter chicken and garlic naan arrived hot and the gravy was still bubbling. Best in Jubilee Hills.', area: 'Jubilee Hills' },
  { id: 't2', name: 'Karthik M.', rating: 5, text: 'Ordered the tandoori full for a family dinner. Charred perfectly, and the free delivery over ₹499 is a win.', area: 'Madhapur' },
  { id: 't3', name: 'Ayesha K.', rating: 4, text: 'Paneer butter masala with kulcha is my weekly order now. Packaging is neat and never leaks.', area: 'Gachibowli' },
  { id: 't4', name: 'Vikram S.', rating: 5, text: 'Fried rice at 11 pm that still tastes wok-fresh. Tracking is accurate to the minute.', area: 'Banjara Hills' },
]

const reviewTemplates = [
  ['Sneha R.', 5, 'Came hot, packed well and tasted exactly like a home-style feast.'],
  ['Karthik M.', 5, 'Generous portion and the spice level was spot on. Ordered again the next day.'],
  ['Ayesha K.', 4, 'Lovely flavour. Would have liked a little more gravy, but no complaints.'],
  ['Vikram S.', 5, 'Fresh, not oily at all. This is my go-to order now.'],
  ['Priya N.', 4, 'Good value for the price and delivery was quicker than promised.'],
]

const reviews = []
for (const product of products) {
  const seed = hash(product.name)
  for (let i = 0; i < 3; i += 1) {
    const [name, rating, comment] = reviewTemplates[(seed + i) % reviewTemplates.length]
    reviews.push({
      id: `${product.id}-r${i + 1}`,
      productId: product.id,
      name,
      rating,
      comment,
      at: new Date(Date.UTC(2026, 10, 2 - i * 3)).toISOString(),
    })
  }
}

const settings = {
  restaurantOpen: true,
  deliveryFee: 40,
  freeDeliveryAbove: 499,
  taxPercent: 5,
  phone: '+91 90000 00000',
  address: 'SM Foods, Main Road, Hyderabad',
  hours: '11:00 AM – 11:30 PM, daily',
  announcement: 'Free delivery on orders above ₹499 · Freshly cooked to order',
  outlet: 'jubilee-hills',
  packingFee: 0,
  minOrder: 99,
  deliveryRadius: '8 km',
  email: 'hello@smfoods.in',
  about:
    'SM Foods started with a single clay tandoor and a short menu of breads and curries. Today three kitchens across Hyderabad cook the same recipes to order — no reheating, no shortcuts.',
}

export const seedData = {
  categories,
  products,
  settings,
  addons,
  coupons,
  outlets,
  partners: partners.map(({ password, ...partner }) => ({ ...partner, passwordHash: hashPassword(password) })),
  testimonials,
  reviews,
  users: [],
  orders: [],
}
