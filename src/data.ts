import { Restaurant, DeliveryPartner, Order, OrderStatus } from './types';

export const INITIAL_RESTAURANTS: Restaurant[] = [
  {
    id: 'rest-1',
    name: 'Star Arabian Kitchen',
    rating: 4.5,
    ratingCount: 253,
    deliveryTimeMin: 20,
    deliveryTimeMax: 25,
    categories: ['Chinese', 'Biryani', 'Arabian', 'Beverages'],
    address: '1157090, Pernambut, Ambur, Tamil Nadu',
    distanceKm: 0.1,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=60',
    offers: '60% OFF UPTO ₹120',
    hasOneBenefits: true,
    opensAt: '09:00 am',
    closesAt: '11:00 pm',
    isOnline: true,
    loginId: 'star',
    password: '123',
    walletBalance: 2450.00,
    gpayAccount: 'stararabian@okaxis',
    payoutCycleDays: 7,
    nextPayoutDate: '09-Jul-2026',
    salesHistory: [
      { date: '26-Jun-2026', amount: 3500.00, orderCount: 12 },
      { date: '27-Jun-2026', amount: 4200.00, orderCount: 15 },
      { date: '28-Jun-2026', amount: 5100.00, orderCount: 19 },
      { date: '29-Jun-2026', amount: 2800.00, orderCount: 10 },
      { date: '30-Jun-2026', amount: 3100.00, orderCount: 11 },
      { date: '01-Jul-2026', amount: 4500.00, orderCount: 16 },
      { date: '02-Jul-2026', amount: 1800.00, orderCount: 7 }
    ],
    payoutHistory: [
      { date: '25-Jun-2026', amount: 18500.00, txId: 'TXN54129752311', status: 'COMPLETED' },
      { date: '18-Jun-2026', amount: 14200.00, txId: 'TXN32145698523', status: 'COMPLETED' }
    ],
    menu: [
      {
        id: 'dish-1-1',
        name: 'Chicken Kati Roll',
        price: 114.00,
        description: 'Savory spiced chicken cooked with onions and bell peppers, rolled in soft flaky paratha roll.',
        category: 'Shawarma',
        image: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-1-2',
        name: 'Kfc Broasted Prawn',
        price: 223.00,
        description: 'Crispy deep-fried jumbo prawns seasoned with a secret spicy seasoning blend.',
        category: 'Chinese',
        image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-1-3',
        name: 'Special Chicken Biryani',
        price: 180.00,
        description: 'Classic fragrant basmati rice layered with juicy pieces of chicken, fried onions, saffron and fresh herbs.',
        category: 'Biryani',
        image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-1-4',
        name: 'Club Sandwich Supreme',
        price: 120.00,
        description: 'Triple-decker sandwich with grilled chicken, egg, cheese, lettuce, tomato, and garlic mayo.',
        category: 'Sandwich',
        image: 'https://images.unsplash.com/photo-1567234669003-dce7a7a88821?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      }
    ]
  },
  {
    id: 'rest-2',
    name: 'Alif Restaurant',
    rating: 4.5,
    ratingCount: 97,
    deliveryTimeMin: 10,
    deliveryTimeMax: 15,
    categories: ['Chinese', 'Biryani', 'South Indian', 'Tandoori'],
    address: 'Pernambut, Vellore, Tamil Nadu',
    distanceKm: 0.7,
    image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=60',
    offers: 'FREE DELIVERY + 10% OFF',
    hasOneBenefits: true,
    opensAt: '10:00 am',
    closesAt: '10:30 pm',
    isOnline: true,
    loginId: 'alif',
    password: '456',
    walletBalance: 1280.00,
    gpayAccount: 'alifbiryani@okicici',
    payoutCycleDays: 7,
    nextPayoutDate: '09-Jul-2026',
    salesHistory: [
      { date: '26-Jun-2026', amount: 2100.00, orderCount: 8 },
      { date: '27-Jun-2026', amount: 2900.00, orderCount: 11 },
      { date: '28-Jun-2026', amount: 3100.00, orderCount: 12 },
      { date: '29-Jun-2026', amount: 1500.00, orderCount: 5 },
      { date: '30-Jun-2026', amount: 2400.00, orderCount: 9 },
      { date: '01-Jul-2026', amount: 3800.00, orderCount: 14 },
      { date: '02-Jul-2026', amount: 1200.00, orderCount: 4 }
    ],
    payoutHistory: [
      { date: '25-Jun-2026', amount: 12400.00, txId: 'TXN98541235689', status: 'COMPLETED' }
    ],
    menu: [
      {
        id: 'dish-2-1',
        name: 'Paneer Butter Masala',
        price: 160.00,
        description: 'Soft cottage cheese cubes simmered in a mildly sweet, rich tomato cream butter gravy.',
        category: 'South Indian',
        image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-2-2',
        name: 'Triple Schezwan Rice',
        price: 190.00,
        description: 'Combination of fried rice, crispy noodles, and spicy schezwan gravy with mixed veggies.',
        category: 'Chinese',
        image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-2-3',
        name: 'Mutton Dum Biryani',
        price: 240.00,
        description: 'Slow-cooked mutton with premium long-grain basmati rice, mint, coriander, and native spices.',
        category: 'Biryani',
        image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      }
    ]
  },
  {
    id: 'rest-3',
    name: 'Hotel Ohm Sri Saravana Bhavan',
    rating: 4.4,
    ratingCount: 5,
    deliveryTimeMin: 10,
    deliveryTimeMax: 15,
    categories: ['South Indian', 'Indian', 'Thalis', 'Vegetarian'],
    address: '18, Flower Garden St, Pernampattu, Vellore',
    distanceKm: 0.8,
    image: 'https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=500&auto=format&fit=crop&q=60',
    offers: '60% OFF UPTO ₹120',
    hasOneBenefits: false,
    opensAt: '07:00 am',
    closesAt: '10:00 pm',
    isOnline: true,
    loginId: 'saravana',
    password: '789',
    walletBalance: 650.00,
    gpayAccount: 'saravana@okhdfc',
    payoutCycleDays: 7,
    nextPayoutDate: '09-Jul-2026',
    salesHistory: [
      { date: '26-Jun-2026', amount: 1100.00, orderCount: 6 },
      { date: '27-Jun-2026', amount: 1400.00, orderCount: 8 },
      { date: '28-Jun-2026', amount: 1900.00, orderCount: 11 },
      { date: '29-Jun-2026', amount: 850.00, orderCount: 4 },
      { date: '30-Jun-2026', amount: 1200.00, orderCount: 7 },
      { date: '01-Jul-2026', amount: 1600.00, orderCount: 9 },
      { date: '02-Jul-2026', amount: 750.00, orderCount: 3 }
    ],
    payoutHistory: [
      { date: '25-Jun-2026', amount: 8900.00, txId: 'TXN65412398574', status: 'COMPLETED' }
    ],
    menu: [
      {
        id: 'dish-3-1',
        name: 'Special Ghee Roast Dosa',
        price: 90.00,
        description: 'Super crispy and thin paper-like dosa cooked with pure clarified butter (ghee), served with 3 chutneys and sambar.',
        category: 'South Indian',
        image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-3-2',
        name: 'Saravana Special Veg Thali',
        price: 150.00,
        description: 'Traditional heavy South Indian lunch meal with Rice, Sambar, Rasam, Kootu, Poriyal, Curd, Appalam, and Sweet Payasam.',
        category: 'South Indian',
        image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      },
      {
        id: 'dish-3-3',
        name: 'Steam Idli (2 Nos)',
        price: 40.00,
        description: 'Soft-as-pillow steamed rice and black gram cakes served piping hot with native vegetable sambar.',
        category: 'South Indian',
        image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=60',
        isAvailable: true
      }
    ]
  }
];

export const INITIAL_PARTNERS: DeliveryPartner[] = [
  {
    id: 'partner-1',
    name: 'SANGAR KAMESH',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=60',
    isOnline: true,
    status: 'IDLE',
    earnings: 40,
    completedCount: 4,
    dailyIncentiveProgress: 4,
    loginId: 'sangar',
    password: '123',
    phone: '9876543210',
    isApproved: true,
    floatingCash: 560,
    wallet: 40,
    floatingCashMode: 'ACCUMULATE'
  },
  {
    id: 'partner-2',
    name: 'ARUN KUMAR',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=60',
    isOnline: false,
    status: 'IDLE',
    earnings: 0,
    completedCount: 0,
    dailyIncentiveProgress: 0,
    loginId: 'arun',
    password: '456',
    phone: '9876543211',
    isApproved: true,
    floatingCash: 0,
    wallet: 0,
    floatingCashMode: 'ACCUMULATE'
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'order-101',
    shortId: '9184',
    passcode: '4321',
    restaurantId: 'rest-1',
    restaurantName: 'Star Arabian Kitchen',
    restaurantAddress: '1157090, Pernambut, Ambur, Tamil Nadu',
    items: [
      {
        dish: {
          id: 'dish-1-4',
          name: 'Club Sandwich Supreme',
          price: 120.00,
          description: 'Triple-decker sandwich...',
          category: 'Sandwich',
          image: '',
          isAvailable: true
        },
        quantity: 1
      }
    ],
    itemTotal: 120.00,
    packingCharges: 0,
    gst: 0,
    deliveryCharge: 20,
    total: 140.00,
    status: OrderStatus.DELIVERED,
    customerName: 'Sanjay Kumar',
    customerAddress: 'Ambur Bypass, Pernambut',
    customerPhone: '+91 94432 12345',
    createdAt: '10:30 AM',
    notes: '',
    preparationTimeLeftSec: 0,
    deliveryPartnerId: 'partner-1',
    assignedPartnerName: 'SANGAR KAMESH',
    isUrgent: false,
    paymentMode: 'COD',
    orderDate: '04-Jul-2026',
  },
  {
    id: 'order-102',
    shortId: '9185',
    passcode: '8765',
    restaurantId: 'rest-1',
    restaurantName: 'Star Arabian Kitchen',
    restaurantAddress: '1157090, Pernambut, Ambur, Tamil Nadu',
    items: [
      {
        dish: {
          id: 'dish-1-4',
          name: 'Club Sandwich Supreme',
          price: 120.00,
          description: 'Triple-decker sandwich...',
          category: 'Sandwich',
          image: '',
          isAvailable: true
        },
        quantity: 1
      }
    ],
    itemTotal: 120.00,
    packingCharges: 0,
    gst: 0,
    deliveryCharge: 20,
    total: 140.00,
    status: OrderStatus.DELIVERED,
    customerName: 'Rahul Dev',
    customerAddress: 'MIG Colony, Pernambut',
    customerPhone: '+91 94432 54321',
    createdAt: '11:15 AM',
    notes: '',
    preparationTimeLeftSec: 0,
    deliveryPartnerId: 'partner-1',
    assignedPartnerName: 'SANGAR KAMESH',
    isUrgent: false,
    paymentMode: 'COD',
    orderDate: '04-Jul-2026',
  }
];
