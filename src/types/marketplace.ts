export type MainCategory = 'grocery' | 'hotel_food' | 'cafes';

export type UserRole = 'customer' | 'shop_owner' | 'hotel_owner' | 'cafe_owner' | 'admin';

export interface LocationVillage {
  name: string;
  lat: number;
  lng: number;
}

export interface CityLocation {
  name: string;
  region: string;
  villages: LocationVillage[];
}

export interface UserAccount {
  id: string;
  firstName: string;
  lastName: string;
  dob: string;
  contact: string; // real email or phone
  contactType: 'email' | 'phone';
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  verified: boolean;
  verificationCode?: string;
  city: string;
  village: string;
  address: string;
  phone: string;
  walletBalance: number;
  avatarUrl?: string;
  shopId?: string;
  createdAt: string;
  // Password reset state managed by Admin
  resetApproved?: boolean;
}

export interface Shop {
  id: string;
  ownerId: string;
  name: string;
  category: MainCategory;
  city: string;
  village: string;
  address: string;
  phone: string;
  openingHours: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  verified: boolean;
  rewardRule?: RewardRule;
  coverImage: string;
  createdAt: string;
}

export interface RewardRule {
  enabled: boolean;
  spendThreshold: number; // e.g., 5000 PKR
  rewardAmount: number; // e.g., 200 PKR cashback
  description: string;
}

export interface ProductComment {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  text: string;
  ownerReply?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  shopId: string;
  ownerId: string;
  shopName: string;
  category: MainCategory;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  unit?: string;
  images: string[];
  city: string;
  village: string;
  lat: number;
  lng: number;
  isOffer: boolean;
  offerLabel?: string;
  validUntil?: string;
  likes: string[]; // user IDs
  comments: ProductComment[];
  isDemo?: boolean;
  createdAt: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerContact: string;
  shopId: string;
  shopName: string;
  ownerId: string;
  productId: string;
  productTitle: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  pickupNote?: string;
  fulfillmentNote?: string;
  status: OrderStatus;
  readyEtaMinutes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  recipientRole: 'customer' | 'owner' | 'admin' | 'user';
  recipientUserId?: string;
  title: string;
  message: string;
  type: 'offer' | 'order' | 'reward' | 'subscription' | 'ad' | 'alert' | 'password_reset';
  productId?: string;
  shopId?: string;
  city?: string;
  village?: string;
  readBy: string[];
  createdAt: string;
}

export type AdPlanKey = 'weekly' | 'biweekly' | 'monthly';

export interface BannerAd {
  id: string;
  ownerId: string;
  shopId: string;
  shopName: string;
  title: string;
  subtitle: string;
  priceHighlight?: string;
  imageUrl: string;
  city: string;
  village: string;
  plan: AdPlanKey;
  price: number;
  transactionId: string;
  screenshotUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  isPlatformDefault?: boolean;
  createdAt: string;
  expiresAt?: string;
}

export interface SubscriptionRequest {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerContact: string;
  shopName: string;
  planName: string;
  amount: number;
  transactionId: string;
  screenshotUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  expiresAt?: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  shopId: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  expiryDate: string; // YYYY-MM-DD
  updatedAt: string;
}

export interface KhataPayment {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface KhataEntry {
  id: string;
  ownerId: string;
  shopId: string;
  customerName: string;
  whatsapp: string;
  amountOwed: number;
  originalAmount: number;
  note: string;
  createdAt: string;
  lastPaymentDate: string; // Used for 7-day overdue alert
  payments: KhataPayment[];
}

export interface LoyaltyCustomer {
  id: string;
  ownerId: string;
  shopId: string;
  customerName: string;
  phone: string;
  totalOrders: number;
  totalSpent: number;
  lastVisitDate: string; // YYYY-MM-DD or ISO
  notes?: string;
}

export interface RewardClaim {
  id: string;
  customerId: string;
  customerName: string;
  customerContact: string;
  shopId: string;
  shopName: string;
  ownerId: string;
  purchaseAmount: number;
  requestedReward: number;
  receiptNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
}

export interface WithdrawalRequest {
  id: string;
  customerId: string;
  customerName: string;
  customerContact: string;
  method: 'Easypaisa' | 'JazzCash' | 'Bank Transfer';
  accountNumber: string;
  accountTitle: string;
  amount: number;
  status: 'pending' | 'paid' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
}

export interface PasswordResetRequest {
  id: string;
  contact: string;
  userId?: string;
  userName?: string;
  status: 'pending' | 'approved' | 'completed' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
}

export interface PlatformSettings {
  easypaisaNumber: string;
  easypaisaTitle: string;
  monthlySubscriptionPrice: number;
  adWeeklyPrice: number;
  adBiweeklyPrice: number;
  adMonthlyPrice: number;
  adminEmail: string;
}

export interface MarketplaceState {
  users: UserAccount[];
  shops: Shop[];
  products: Product[];
  orders: Order[];
  notifications: AppNotification[];
  bannerAds: BannerAd[];
  subscriptions: SubscriptionRequest[];
  inventory: InventoryItem[];
  khata: KhataEntry[];
  loyalty: LoyaltyCustomer[];
  rewardClaims: RewardClaim[];
  withdrawals: WithdrawalRequest[];
  passwordResets: PasswordResetRequest[];
  settings: PlatformSettings;
}

export type AppView = 'customer' | 'owner' | 'auth' | 'admin';
export type CustomerTab = 'home' | 'nearby' | 'orders' | 'rewards' | 'profile';
export type OwnerTab =
  | 'overview'
  | 'listings'
  | 'orders'
  | 'engagement'
  | 'inventory'
  | 'khata'
  | 'loyalty'
  | 'rewards'
  | 'ads'
  | 'profile';
export type AdminTab =
  | 'overview'
  | 'approvals'
  | 'orders'
  | 'listings'
  | 'shops'
  | 'users'
  | 'owner_tools'
  | 'rewards'
  | 'notifications'
  | 'settings';
