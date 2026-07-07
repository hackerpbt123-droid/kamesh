export enum OrderStatus {
  PLACED = 'PLACED',
  PREPARING = 'PREPARING',
  READY = 'READY',
  PICKED_UP = 'PICKED_UP',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  OUT_OF_STOCK = 'OUT_OF_STOCK'
}

export interface Dish {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  image: string;
  isAvailable: boolean;
  restockTime?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  rating: number;
  ratingCount: number;
  deliveryTimeMin: number;
  deliveryTimeMax: number;
  categories: string[];
  address: string;
  distanceKm: number;
  image: string;
  offers: string;
  hasOneBenefits: boolean;
  menu: Dish[];
  closesAt: string;
  opensAt?: string;
  isOnline: boolean;
  loginId?: string;
  password?: string;
  walletBalance?: number;
  gpayAccount?: string;
  payoutCycleDays?: number;
  nextPayoutDate?: string;
  salesHistory?: { date: string; amount: number; orderCount: number }[];
  payoutHistory?: { date: string; amount: number; txId: string; status: 'COMPLETED' | 'PENDING' }[];
  latitude?: number;
  longitude?: number;
  isApproved?: boolean;
  phone?: string;
}

export interface OrderItem {
  dish: Dish;
  quantity: number;
}

export interface Order {
  id: string; // Full ID like #24179725133-6658
  shortId: string; // Last 4 digits like 6658
  passcode: string; // Pick up passcode like 2606
  restaurantId: string;
  restaurantName: string;
  restaurantAddress: string;
  items: OrderItem[];
  itemTotal: number;
  packingCharges: number;
  gst: number;
  deliveryCharge?: number;
  total: number;
  status: OrderStatus;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  createdAt: string;
  notes: string;
  preparationTimeLeftSec: number; // e.g. for "Mark ready in 00:47 sec"
  restaurantConfirmCountdownSec?: number; // count down seconds for restaurant confirmation
  partnerAssignCountdownSec?: number; // count down seconds for partner assignment
  deliveryPartnerId?: string;
  assignedPartnerName?: string;
  assignedPartnerAvatar?: string;
  assignedPartnerWaitingMin?: number;
  isUrgent: boolean;
  delayedMin?: number;
  handoverTimeLeftSec?: number; // for ready status countdown e.g., "Handover in 02:59 mins"
  paymentMode?: 'GPAY' | 'COD';
  rating?: number;
  review?: string;
  restaurantLat?: number;
  restaurantLng?: number;
  customerLat?: number;
  customerLng?: number;
  orderDate?: string;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  avatar: string;
  isOnline: boolean;
  status: 'IDLE' | 'GOING_TO_RESTAURANT' | 'WAITING_AT_RESTAURANT' | 'DELIVERING' | 'COMPLETED';
  activeOrderId?: string;
  earnings: number;
  completedCount: number;
  dailyIncentiveProgress: number; // e.g. 20
  loginId?: string;
  password?: string;
  phone?: string;
  isApproved?: boolean;
  selfieUrl?: string;
  floatingCash?: number;
  wallet?: number;
  floatingCashMode?: 'OVERWRITE' | 'ACCUMULATE' | 'ADD_2X' | 'REMOVE_2X';
}

export interface Customer {
  name: string;
  phone: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export interface EcosystemState {
  restaurants: Restaurant[];
  orders: Order[];
  partners: DeliveryPartner[];
  activeOrderFilter: 'Preparing' | 'Ready' | 'Picked up';
}
