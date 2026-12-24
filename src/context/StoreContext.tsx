import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  MarketplaceState,
  UserAccount,
  UserRole,
  Shop,
  Product,
  ProductComment,
  Order,
  OrderStatus,
  BannerAd,
  AdPlanKey,
  InventoryItem,
  KhataEntry,
  KhataPayment,
  LoyaltyCustomer,
  RewardRule,
  PlatformSettings,
  MainCategory,
} from '../types/marketplace';
import { buildInitialSeedState, IMG_GROCERY, IMG_KARAHI, IMG_CHAI } from '../data/seedData';
import { findVillageCoords } from '../data/locations';
import { subscribeToMarketplace, pushMarketplaceState } from '../lib/firebase';
import { generateId, hashPassword, verifyPassword } from '../lib/helpers';
import { ToastItem } from '../components/BrandUI';

const LOCAL_STATE_KEY = 'tata_marketplace_state_v1';
const SESSION_KEY = 'tata_marketplace_user_id_v1';

/** Firebase Realtime Database omits empty arrays, so normalize safely on read. */
function normalizeState(raw: Partial<MarketplaceState> | null): MarketplaceState {
  const seed = buildInitialSeedState();
  if (!raw) return seed;

  const normalizeArray = <T,>(val: unknown): T[] => {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter(Boolean) as T[];
    if (typeof val === 'object') return Object.values(val) as T[];
    return [];
  };

  const DEMO_PRODUCT_IDS = new Set([
    'prod_sugar_1kg',
    'prod_karahi_full',
    'prod_chai_combo',
    'prod_grocery_bundle',
    'prod_chapli_platter',
    'prod_basmati_sugar_topi',
    'prod_mardan_tea',
  ]);

  const rawProducts = normalizeArray<Product>(raw.products).map((p) => ({
    ...p,
    images: normalizeArray<string>(p.images),
    likes: normalizeArray<string>(p.likes),
    comments: normalizeArray<ProductComment>(p.comments),
    isDemo: p.isDemo ?? DEMO_PRODUCT_IDS.has(p.id),
  }));

  // If any real (non-demo) product exists, automatically strip out temporary demo products
  const hasRealProduct = rawProducts.some((p) => !p.isDemo);
  const products = hasRealProduct ? rawProducts.filter((p) => !p.isDemo) : rawProducts;

  const khata = normalizeArray<KhataEntry>(raw.khata).map((k) => ({
    ...k,
    payments: normalizeArray<KhataPayment>(k.payments),
  }));

  const notifications = normalizeArray(raw.notifications).map((n: any) => ({
    ...n,
    readBy: normalizeArray<string>(n.readBy),
  }));

  const rawAds = normalizeArray<BannerAd>(raw.bannerAds);
  const hasRealApprovedAd = rawAds.some((a) => !a.isPlatformDefault && a.status === 'approved');
  const bannerAds = rawAds.length > 0
    ? (hasRealApprovedAd ? rawAds.filter((a) => !a.isPlatformDefault) : rawAds)
    : seed.bannerAds;

  return {
    users: normalizeArray<UserAccount>(raw.users).length > 0 ? normalizeArray<UserAccount>(raw.users) : seed.users,
    shops: normalizeArray<Shop>(raw.shops).length > 0 ? normalizeArray<Shop>(raw.shops) : seed.shops,
    products: products.length > 0 ? products : seed.products,
    orders: normalizeArray<Order>(raw.orders),
    notifications,
    bannerAds,
    subscriptions: normalizeArray(raw.subscriptions),
    inventory: normalizeArray<InventoryItem>(raw.inventory),
    khata,
    loyalty: normalizeArray<LoyaltyCustomer>(raw.loyalty),
    rewardClaims: normalizeArray(raw.rewardClaims),
    withdrawals: normalizeArray(raw.withdrawals),
    passwordResets: normalizeArray(raw.passwordResets),
    settings: { ...seed.settings, ...(raw.settings || {}) },
  };
}

interface RegisterPayload {
  firstName: string;
  lastName: string;
  dob: string;
  contact: string;
  contactType: 'email' | 'phone';
  password: string;
  role: Exclude<UserRole, 'admin'>;
  city: string;
  village: string;
  address: string;
  shopName?: string;
}

interface StoreContextValue {
  state: MarketplaceState;
  currentUser: UserAccount | null;
  currentShop: Shop | null;
  isOwnerUnlocked: boolean;
  ownerSubscriptionStatus: 'none' | 'pending' | 'approved' | 'rejected';
  syncStatus: 'connecting' | 'connected' | 'local';
  selectedCity: string;
  selectedVillage: string;
  setSelectedLocation: (city: string, village: string) => void;
  toasts: ToastItem[];
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;

  // Auth
  login: (contact: string, password: string) => Promise<{ ok: boolean; error?: string; user?: UserAccount }>;
  register: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string; code?: string; user?: UserAccount }>;
  verifyAccountCode: (userId: string, code: string) => boolean;
  requestPasswordReset: (contact: string) => { ok: boolean; error?: string };
  checkResetApproval: (contact: string) => 'none' | 'pending' | 'approved' | 'rejected' | 'completed';
  completePasswordReset: (contact: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateCurrentUserProfile: (updates: Partial<Pick<UserAccount, 'firstName' | 'lastName' | 'address' | 'city' | 'village' | 'phone'>>) => void;

  // Customer marketplace
  toggleLikeProduct: (productId: string) => void;
  addProductComment: (productId: string, rating: number, text: string) => void;
  replyToProductComment: (productId: string, commentId: string, reply: string) => void;
  placePickupOrder: (product: Product, quantity: number, pickupNote?: string) => Order | null;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  submitRewardClaim: (shopId: string, purchaseAmount: number, receiptNote?: string) => { ok: boolean; error?: string };
  submitWithdrawalRequest: (payload: {
    method: 'Easypaisa' | 'JazzCash' | 'Bank Transfer';
    accountNumber: string;
    accountTitle: string;
    amount: number;
  }) => { ok: boolean; error?: string };

  // Owner Dashboard
  ensureOwnerShop: () => Shop | null;
  submitSubscriptionRequest: (transactionId: string, screenshotUrl?: string) => { ok: boolean; error?: string };
  addProductListing: (payload: {
    title: string;
    description: string;
    price: number;
    originalPrice?: number;
    unit?: string;
    category: MainCategory;
    images: string[];
    city: string;
    village: string;
    isOffer: boolean;
    offerLabel?: string;
    validUntil?: string;
  }) => void;
  deleteProductListing: (productId: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, etaMinutes?: number, note?: string) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'ownerId' | 'shopId' | 'updatedAt'>) => void;
  updateInventoryItem: (id: string, updates: Partial<InventoryItem>) => void;
  deleteInventoryItem: (id: string) => void;
  addKhataEntry: (entry: { customerName: string; whatsapp: string; amountOwed: number; note: string }) => void;
  recordKhataPayment: (id: string, amount: number, note?: string) => void;
  updateKhataEntry: (id: string, updates: Partial<KhataEntry>) => void;
  deleteKhataEntry: (id: string) => void;
  addLoyaltyCustomer: (payload: { customerName: string; phone: string; totalOrders: number; totalSpent: number; lastVisitDate: string; notes?: string }) => void;
  logLoyaltyVisit: (id: string, purchaseAmount: number) => void;
  deleteLoyaltyCustomer: (id: string) => void;
  updateShopRewardRule: (rule: RewardRule) => void;
  reviewRewardClaim: (claimId: string, decision: 'approved' | 'rejected') => void;
  submitBannerAd: (payload: {
    title: string;
    subtitle: string;
    imageUrl: string;
    city: string;
    village: string;
    plan: AdPlanKey;
    transactionId: string;
    screenshotUrl?: string;
  }) => void;
  updateShopProfile: (updates: Partial<Shop>) => void;

  // Admin Panel
  reviewSubscription: (subId: string, decision: 'approved' | 'rejected') => void;
  reviewBannerAd: (adId: string, decision: 'approved' | 'rejected') => void;
  reviewPasswordReset: (resetId: string, decision: 'approved' | 'rejected') => void;
  reviewWithdrawal: (withdrawalId: string, decision: 'paid' | 'rejected') => void;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => void;
  adminDeleteBannerAd: (adId: string) => void;
  adminDeleteOrder: (orderId: string) => void;
  adminToggleShopVerified: (shopId: string) => void;
  adminDeleteShop: (shopId: string) => void;
  adminToggleUserVerified: (userId: string) => void;
  adminUpdateUserWallet: (userId: string, balance: number) => void;
  adminDeleteUser: (userId: string) => void;
  adminDeleteProductComment: (productId: string, commentId: string) => void;
  adminBroadcastNotification: (payload: {
    title: string;
    message: string;
    recipientRole: 'customer' | 'owner';
    city?: string;
    village?: string;
  }) => void;
  adminDeleteNotification: (notificationId: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MarketplaceState>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STATE_KEY);
      if (saved) return normalizeState(JSON.parse(saved));
    } catch {
      // ignore corrupted cache
    }
    return buildInitialSeedState();
  });

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY) || 'user_customer_1';
    } catch {
      return 'user_customer_1';
    }
  });

  const [selectedCity, setSelectedCity] = useState<string>('Swabi');
  const [selectedVillage, setSelectedVillage] = useState<string>('Dagai');
  const [syncStatus, setSyncStatus] = useState<'connecting' | 'connected' | 'local'>('connecting');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seededPasswordsRef = useRef(false);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Ensure demo seeded users have real WebCrypto SHA-256 hashes (password: demo1234)
  useEffect(() => {
    if (seededPasswordsRef.current) return;
    seededPasswordsRef.current = true;
    const missingHash = state.users.some((u) => !u.passwordHash);
    if (!missingHash) return;

    (async () => {
      const updatedUsers = await Promise.all(
        state.users.map(async (u) => {
          if (u.passwordHash) return u;
          const { hash, salt } = await hashPassword('demo1234', u.passwordSalt || undefined);
          return { ...u, passwordHash: hash, passwordSalt: salt };
        })
      );
      setState((prev) => {
        const next = { ...prev, users: updatedUsers };
        try {
          localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
        return next;
      });
    })();
  }, [state.users]);

  // Subscribe to Firebase Realtime Database (`sabi-3ea84`)
  useEffect(() => {
    const unsub = subscribeToMarketplace(
      (remoteData) => {
        if (remoteData) {
          const normalized = normalizeState(remoteData);
          setState(normalized);
          try {
            localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(normalized));
          } catch {
            // ignore
          }
        }
      },
      (status) => {
        setSyncStatus(status);
      }
    );
    return unsub;
  }, []);

  // Sync helper: updates local state + localStorage + Firebase RTDB
  const commit = useCallback((updater: (prev: MarketplaceState) => MarketplaceState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      pushMarketplaceState(next).catch(() => {
        // fallback stays safely cached locally
      });
      return next;
    });
  }, []);

  const setSelectedLocation = useCallback((city: string, village: string) => {
    setSelectedCity(city);
    setSelectedVillage(village);
  }, []);

  const currentUser = state.users.find((u) => u.id === currentUserId) || null;

  const currentShop = currentUser
    ? state.shops.find((s) => s.ownerId === currentUser.id || (currentUser.shopId && s.id === currentUser.shopId)) || null
    : null;

  // Owner subscription status (admin email is always unlocked for testing)
  const ownerSubs = currentUser
    ? state.subscriptions
        .filter((s) => s.ownerId === currentUser.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];
  const latestSub = ownerSubs[0];
  const ownerSubscriptionStatus: 'none' | 'pending' | 'approved' | 'rejected' = latestSub
    ? latestSub.status
    : 'none';
  const isOwnerUnlocked = Boolean(
    currentUser && (currentUser.role === 'admin' || ownerSubscriptionStatus === 'approved')
  );

  // Sync default location when user logs in
  useEffect(() => {
    if (currentUser?.city && currentUser?.village) {
      setSelectedCity(currentUser.city);
      setSelectedVillage(currentUser.village);
    }
  }, [currentUser?.id]);

  // --- AUTH ---
  const login = useCallback(
    async (contact: string, password: string) => {
      const needle = contact.trim().toLowerCase();
      const user = state.users.find((u) => u.contact.trim().toLowerCase() === needle);
      if (!user) {
        return { ok: false, error: 'No account found with this email or phone number.' };
      }
      // If hash wasn't hydrated yet on instant click, hydrate check for demo accounts
      let valid = false;
      if (!user.passwordHash && (user.id.startsWith('user_admin_') || user.id.startsWith('user_owner_') || user.id.startsWith('user_customer_'))) {
        valid = password === 'demo1234';
      } else {
        valid = await verifyPassword(password, user.passwordSalt, user.passwordHash);
      }
      if (!valid) {
        return { ok: false, error: 'Incorrect password. Please try again or use Forgot Password.' };
      }
      setCurrentUserId(user.id);
      try {
        localStorage.setItem(SESSION_KEY, user.id);
      } catch {
        // ignore
      }
      showToast(`Welcome back, ${user.firstName}!`, 'success');
      return { ok: true, user };
    },
    [state.users, showToast]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const needle = payload.contact.trim().toLowerCase();
      if (state.users.some((u) => u.contact.trim().toLowerCase() === needle)) {
        return { ok: false, error: 'An account with this email or phone number already exists.' };
      }
      const { hash, salt } = await hashPassword(payload.password);
      const userId = generateId('user');
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const coords = findVillageCoords(payload.city, payload.village);

      let newShop: Shop | null = null;
      if (payload.role !== 'customer') {
        const cat: MainCategory =
          payload.role === 'hotel_owner'
            ? 'hotel_food'
            : payload.role === 'cafe_owner'
              ? 'cafes'
              : 'grocery';
        const cover = cat === 'hotel_food' ? IMG_KARAHI : cat === 'cafes' ? IMG_CHAI : IMG_GROCERY;
        newShop = {
          id: generateId('shop'),
          ownerId: userId,
          name: payload.shopName?.trim() || `${payload.firstName}'s ${cat === 'hotel_food' ? 'Hotel & Food' : cat === 'cafes' ? 'Cafe' : 'Kiryana Store'}`,
          category: cat,
          city: payload.city,
          village: payload.village,
          address: payload.address || `${payload.village}, ${payload.city}`,
          phone: payload.contactType === 'phone' ? payload.contact : '',
          openingHours: '8:00 AM – 10:00 PM',
          description: 'New local business on Tata Marketplace.',
          lat: coords.lat,
          lng: coords.lng,
          rating: 5.0,
          reviewCount: 0,
          verified: false,
          coverImage: cover,
          createdAt: new Date().toISOString(),
        };
      }

      const newUser: UserAccount = {
        id: userId,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        dob: payload.dob,
        contact: payload.contact.trim(),
        contactType: payload.contactType,
        passwordHash: hash,
        passwordSalt: salt,
        role: payload.role,
        verified: false,
        verificationCode: code,
        city: payload.city,
        village: payload.village,
        address: payload.address.trim() || `${payload.village}, ${payload.city}`,
        phone: payload.contactType === 'phone' ? payload.contact.trim() : '',
        walletBalance: 0,
        shopId: newShop?.id,
        createdAt: new Date().toISOString(),
      };

      commit((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        shops: newShop ? [...prev.shops, newShop] : prev.shops,
      }));

      setCurrentUserId(newUser.id);
      try {
        localStorage.setItem(SESSION_KEY, newUser.id);
      } catch {
        // ignore
      }
      return { ok: true, code, user: newUser };
    },
    [state.users, commit]
  );

  const verifyAccountCode = useCallback(
    (userId: string, code: string) => {
      const target = state.users.find((u) => u.id === userId);
      if (!target || target.verificationCode !== code.trim()) return false;
      commit((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, verified: true } : u)),
      }));
      showToast('Account verified successfully!', 'success');
      return true;
    },
    [state.users, commit, showToast]
  );

  const requestPasswordReset = useCallback(
    (contact: string) => {
      const needle = contact.trim().toLowerCase();
      const user = state.users.find((u) => u.contact.trim().toLowerCase() === needle);
      if (!user) {
        return { ok: false, error: 'No account found with that email or phone number.' };
      }
      const existingPending = state.passwordResets.find(
        (r) => r.contact.trim().toLowerCase() === needle && (r.status === 'pending' || r.status === 'approved')
      );
      if (existingPending) {
        return { ok: true };
      }
      const req = {
        id: generateId('rst'),
        contact: user.contact,
        userId: user.id,
        userName: `${user.firstName} ${user.lastName}`,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        passwordResets: [req, ...prev.passwordResets],
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'admin',
            title: 'Password Reset Request',
            message: `${user.firstName} ${user.lastName} (${user.contact}) requested password reset approval.`,
            type: 'password_reset',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast('Reset request sent to Admin Panel for approval.', 'success');
      return { ok: true };
    },
    [state.users, state.passwordResets, commit, showToast]
  );

  const checkResetApproval = useCallback(
    (contact: string) => {
      const needle = contact.trim().toLowerCase();
      const req = state.passwordResets
        .filter((r) => r.contact.trim().toLowerCase() === needle)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return req ? req.status : 'none';
    },
    [state.passwordResets]
  );

  const completePasswordReset = useCallback(
    async (contact: string, newPassword: string) => {
      const needle = contact.trim().toLowerCase();
      const approved = state.passwordResets.find(
        (r) => r.contact.trim().toLowerCase() === needle && r.status === 'approved'
      );
      if (!approved) {
        return { ok: false, error: 'Admin has not approved this password reset request yet.' };
      }
      const { hash, salt } = await hashPassword(newPassword);
      commit((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.contact.trim().toLowerCase() === needle
            ? { ...u, passwordHash: hash, passwordSalt: salt, resetApproved: false }
            : u
        ),
        passwordResets: prev.passwordResets.map((r) =>
          r.id === approved.id ? { ...r, status: 'completed' } : r
        ),
      }));
      showToast('Password updated! You can now sign in with your new password.', 'success');
      return { ok: true };
    },
    [state.passwordResets, commit, showToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    showToast('Signed out.', 'info');
  }, [showToast]);

  const updateCurrentUserProfile = useCallback(
    (updates: Partial<Pick<UserAccount, 'firstName' | 'lastName' | 'address' | 'city' | 'village' | 'phone'>>) => {
      if (!currentUser) return;
      commit((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u)),
      }));
      if (updates.city && updates.village) {
        setSelectedCity(updates.city);
        setSelectedVillage(updates.village);
      }
      showToast('Profile saved.', 'success');
    },
    [currentUser, commit, showToast]
  );

  // --- CUSTOMER MARKETPLACE ---
  const toggleLikeProduct = useCallback(
    (productId: string) => {
      if (!currentUser) {
        showToast('Please sign in to like items.', 'info');
        return;
      }
      commit((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.id !== productId) return p;
          const has = p.likes.includes(currentUser.id);
          return {
            ...p,
            likes: has ? p.likes.filter((id) => id !== currentUser.id) : [...p.likes, currentUser.id],
          };
        }),
      }));
    },
    [currentUser, commit, showToast]
  );

  const addProductComment = useCallback(
    (productId: string, rating: number, text: string) => {
      if (!currentUser) {
        showToast('Please sign in to post a review.', 'info');
        return;
      }
      const cleanText = text.trim();
      if (!cleanText) return;
      const newComment = {
        id: generateId('cmt'),
        userId: currentUser.id,
        userName: `${currentUser.firstName} ${currentUser.lastName}`,
        rating,
        text: cleanText,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, comments: [newComment, ...p.comments] } : p
        ),
      }));
      showToast('Review posted!', 'success');
    },
    [currentUser, commit, showToast]
  );

  const replyToProductComment = useCallback(
    (productId: string, commentId: string, reply: string) => {
      const clean = reply.trim();
      if (!clean) return;
      commit((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.id !== productId) return p;
          return {
            ...p,
            comments: p.comments.map((c) => (c.id === commentId ? { ...c, ownerReply: clean } : c)),
          };
        }),
      }));
      showToast('Reply added.', 'success');
    },
    [commit, showToast]
  );

  const placePickupOrder = useCallback(
    (product: Product, quantity: number, pickupNote?: string) => {
      if (!currentUser) {
        showToast('Please sign in before placing a pickup order.', 'info');
        return null;
      }
      const order: Order = {
        id: generateId('ord').toUpperCase().slice(0, 10),
        customerId: currentUser.id,
        customerName: `${currentUser.firstName} ${currentUser.lastName}`,
        customerContact: currentUser.contact,
        shopId: product.shopId,
        shopName: product.shopName,
        ownerId: product.ownerId,
        productId: product.id,
        productTitle: product.title,
        productImage: product.images[0] || IMG_GROCERY,
        quantity,
        unitPrice: product.price,
        totalPrice: product.price * quantity,
        pickupNote: pickupNote?.trim() || '',
        status: 'pending',
        readyEtaMinutes: 15,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      commit((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'owner',
            recipientUserId: product.ownerId,
            title: `New Pickup Order — ${order.id}`,
            message: `${order.customerName} ordered ${quantity}× ${product.title} (PKR ${order.totalPrice.toLocaleString('en-PK')}). Prepare for pickup in 10–15 min.`,
            type: 'order',
            shopId: product.shopId,
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast('Order sent! Your items will be ready for pickup in 10–15 minutes.', 'success');
      return order;
    },
    [currentUser, commit, showToast]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      const uid = currentUser?.id || 'guest';
      commit((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId && !n.readBy.includes(uid)
            ? { ...n, readBy: [...n.readBy, uid] }
            : n
        ),
      }));
    },
    [currentUser?.id, commit]
  );

  const markAllNotificationsRead = useCallback(() => {
    const uid = currentUser?.id || 'guest';
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.readBy.includes(uid) ? n : { ...n, readBy: [...n.readBy, uid] }
      ),
    }));
  }, [currentUser?.id, commit]);

  const submitRewardClaim = useCallback(
    (shopId: string, purchaseAmount: number, receiptNote?: string) => {
      if (!currentUser) return { ok: false, error: 'Please sign in to claim rewards.' };
      const shop = state.shops.find((s) => s.id === shopId);
      if (!shop || !shop.rewardRule?.enabled) {
        return { ok: false, error: 'This shop does not currently have an active reward rule.' };
      }
      if (purchaseAmount < shop.rewardRule.spendThreshold) {
        return {
          ok: false,
          error: `Minimum spend required is PKR ${shop.rewardRule.spendThreshold.toLocaleString('en-PK')}.`,
        };
      }
      const claim = {
        id: generateId('clm'),
        customerId: currentUser.id,
        customerName: `${currentUser.firstName} ${currentUser.lastName}`,
        customerContact: currentUser.contact,
        shopId: shop.id,
        shopName: shop.name,
        ownerId: shop.ownerId,
        purchaseAmount,
        requestedReward: shop.rewardRule.rewardAmount,
        receiptNote: receiptNote?.trim() || '',
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        rewardClaims: [claim, ...prev.rewardClaims],
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'owner',
            recipientUserId: shop.ownerId,
            title: 'Reward Claim Submitted',
            message: `${claim.customerName} claims PKR ${claim.purchaseAmount} purchase for PKR ${claim.requestedReward} cashback.`,
            type: 'reward',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast('Reward claim sent to the shop owner for approval!', 'success');
      return { ok: true };
    },
    [currentUser, state.shops, commit, showToast]
  );

  const submitWithdrawalRequest = useCallback(
    (payload: {
      method: 'Easypaisa' | 'JazzCash' | 'Bank Transfer';
      accountNumber: string;
      accountTitle: string;
      amount: number;
    }) => {
      if (!currentUser) return { ok: false, error: 'Please sign in first.' };
      if (payload.amount <= 0) return { ok: false, error: 'Enter a valid amount.' };
      if (payload.amount > currentUser.walletBalance) {
        return { ok: false, error: 'Withdrawal amount exceeds your wallet balance.' };
      }
      const req = {
        id: generateId('wd'),
        customerId: currentUser.id,
        customerName: `${currentUser.firstName} ${currentUser.lastName}`,
        customerContact: currentUser.contact,
        ...payload,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, walletBalance: Math.max(0, u.walletBalance - payload.amount) } : u
        ),
        withdrawals: [req, ...prev.withdrawals],
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'admin',
            title: 'New Withdrawal Request',
            message: `${req.customerName} requested PKR ${payload.amount} payout via ${payload.method}.`,
            type: 'reward',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast('Withdrawal request submitted to Admin.', 'success');
      return { ok: true };
    },
    [currentUser, commit, showToast]
  );

  // --- OWNER DASHBOARD ---
  const ensureOwnerShop = useCallback(() => {
    if (!currentUser) return null;
    const existing = state.shops.find((s) => s.ownerId === currentUser.id || (currentUser.shopId && s.id === currentUser.shopId));
    if (existing) return existing;
    const coords = findVillageCoords(currentUser.city, currentUser.village);
    const created: Shop = {
      id: generateId('shop'),
      ownerId: currentUser.id,
      name: `${currentUser.firstName}'s Local Store`,
      category: 'grocery',
      city: currentUser.city || 'Swabi',
      village: currentUser.village || 'Dagai',
      address: currentUser.address || `${currentUser.village}, ${currentUser.city}`,
      phone: currentUser.phone || (currentUser.contactType === 'phone' ? currentUser.contact : ''),
      openingHours: '8:00 AM – 10:00 PM',
      description: 'Local neighborhood business on Tata Marketplace.',
      lat: coords.lat,
      lng: coords.lng,
      rating: 5.0,
      reviewCount: 0,
      verified: false,
      coverImage: IMG_GROCERY,
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({
      ...prev,
      shops: [...prev.shops, created],
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, shopId: created.id } : u)),
    }));
    return created;
  }, [currentUser, state.shops, commit]);

  const submitSubscriptionRequest = useCallback(
    (transactionId: string, screenshotUrl?: string) => {
      if (!currentUser) return { ok: false, error: 'Please sign in first.' };
      if (!transactionId.trim()) return { ok: false, error: 'Please enter the Easypaisa Transaction ID.' };
      const shop = currentShop || ensureOwnerShop();
      const req = {
        id: generateId('sub'),
        ownerId: currentUser.id,
        ownerName: `${currentUser.firstName} ${currentUser.lastName}`,
        ownerContact: currentUser.contact,
        shopName: shop?.name || `${currentUser.firstName}'s Store`,
        planName: 'Owner Premium Monthly',
        amount: state.settings.monthlySubscriptionPrice,
        transactionId: transactionId.trim(),
        screenshotUrl,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        subscriptions: [req, ...prev.subscriptions],
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'admin',
            title: 'Owner Subscription Pending',
            message: `${req.ownerName} (${req.shopName}) submitted PKR ${req.amount} Easypaisa proof (${req.transactionId}).`,
            type: 'subscription',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast('Payment proof submitted! Owner tools will unlock once Admin approves.', 'success');
      return { ok: true };
    },
    [currentUser, currentShop, ensureOwnerShop, state.settings.monthlySubscriptionPrice, commit, showToast]
  );

  const addProductListing = useCallback(
    (payload: {
      title: string;
      description: string;
      price: number;
      originalPrice?: number;
      unit?: string;
      category: MainCategory;
      images: string[];
      city: string;
      village: string;
      isOffer: boolean;
      offerLabel?: string;
      validUntil?: string;
    }) => {
      if (!currentUser) return;
      const shop = currentShop || ensureOwnerShop();
      if (!shop) return;
      const coords = findVillageCoords(payload.city, payload.village);
      const product: Product = {
        id: generateId('prod'),
        shopId: shop.id,
        ownerId: currentUser.id,
        shopName: shop.name,
        category: payload.category,
        title: payload.title.trim(),
        description: payload.description.trim(),
        price: payload.price,
        originalPrice: payload.originalPrice,
        unit: payload.unit?.trim() || '',
        images: payload.images.length > 0 ? payload.images : [IMG_GROCERY],
        city: payload.city,
        village: payload.village,
        lat: coords.lat,
        lng: coords.lng,
        isOffer: payload.isOffer,
        offerLabel: payload.offerLabel?.trim() || '',
        validUntil: payload.validUntil,
        likes: [],
        comments: [],
        isDemo: false,
        createdAt: new Date().toISOString(),
      };

      const DEMO_PRODUCT_IDS = new Set([
        'prod_sugar_1kg',
        'prod_karahi_full',
        'prod_chai_combo',
        'prod_grocery_bundle',
        'prod_chapli_platter',
        'prod_basmati_sugar_topi',
        'prod_mardan_tea',
      ]);

      commit((prev) => {
        // Automatically remove all temporary sample/demo products once a real product is published
        const liveProducts = prev.products.filter((p) => !p.isDemo && !DEMO_PRODUCT_IDS.has(p.id));
        return {
          ...prev,
          products: [product, ...liveProducts],
          notifications: [
            {
              id: generateId('notif'),
              recipientRole: 'customer',
              title: payload.isOffer ? `New Offer in ${payload.village}` : `New Listing in ${payload.village}`,
              message: `${shop.name} posted ${product.title} for PKR ${product.price.toLocaleString('en-PK')}${payload.offerLabel ? ` — ${payload.offerLabel}` : ''}. Tap to view.`,
              type: 'offer',
              productId: product.id,
              shopId: shop.id,
              city: payload.city,
              village: payload.village,
              readBy: [],
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ],
        };
      });
      showToast('Published live! Sample listings removed and nearby customers notified.', 'success');
    },
    [currentUser, currentShop, ensureOwnerShop, commit, showToast]
  );

  const deleteProductListing = useCallback(
    (productId: string) => {
      commit((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
      showToast('Listing removed.', 'info');
    },
    [commit, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, etaMinutes?: number, note?: string) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      commit((prev) => {
        const notifications = [...prev.notifications];
        if (status === 'preparing' || status === 'ready' || status === 'completed') {
          notifications.unshift({
            id: generateId('notif'),
            recipientRole: 'user',
            recipientUserId: target.customerId,
            title:
              status === 'ready'
                ? `Order Ready for Pickup — ${target.shopName}`
                : status === 'preparing'
                  ? `Order Accepted (${etaMinutes || 15} mins)`
                  : `Order Completed`,
            message:
              status === 'ready'
                ? `Your order of ${target.quantity}× ${target.productTitle} is ready! Visit ${target.shopName} to pick it up.`
                : status === 'preparing'
                  ? `${target.shopName} is preparing your ${target.productTitle}. Ready in approx. ${etaMinutes || 15} minutes.`
                  : `Thanks for picking up from ${target.shopName}!`,
            type: 'order',
            shopId: target.shopId,
            readBy: [],
            createdAt: new Date().toISOString(),
          });
        }
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  readyEtaMinutes: etaMinutes ?? o.readyEtaMinutes,
                  fulfillmentNote: note ?? o.fulfillmentNote,
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
          notifications,
        };
      });
      showToast(`Order marked as ${status}.`, 'success');
    },
    [state.orders, commit, showToast]
  );

  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id' | 'ownerId' | 'shopId' | 'updatedAt'>) => {
      if (!currentUser) return;
      const shop = currentShop || ensureOwnerShop();
      if (!shop) return;
      const created: InventoryItem = {
        ...item,
        id: generateId('inv'),
        ownerId: currentUser.id,
        shopId: shop.id,
        updatedAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, inventory: [created, ...prev.inventory] }));
      showToast('Inventory item added.', 'success');
    },
    [currentUser, currentShop, ensureOwnerShop, commit, showToast]
  );

  const updateInventoryItem = useCallback(
    (id: string, updates: Partial<InventoryItem>) => {
      commit((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) =>
          i.id === id ? { ...i, ...updates, updatedAt: new Date().toISOString() } : i
        ),
      }));
    },
    [commit]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== id),
      }));
      showToast('Stock item deleted.', 'info');
    },
    [commit, showToast]
  );

  const addKhataEntry = useCallback(
    (entry: { customerName: string; whatsapp: string; amountOwed: number; note: string }) => {
      if (!currentUser) return;
      const shop = currentShop || ensureOwnerShop();
      if (!shop) return;
      const now = new Date().toISOString();
      const created: KhataEntry = {
        id: generateId('kh'),
        ownerId: currentUser.id,
        shopId: shop.id,
        customerName: entry.customerName.trim(),
        whatsapp: entry.whatsapp.trim(),
        amountOwed: entry.amountOwed,
        originalAmount: entry.amountOwed,
        note: entry.note.trim(),
        createdAt: now,
        lastPaymentDate: now,
        payments: [],
      };
      commit((prev) => ({ ...prev, khata: [created, ...prev.khata] }));
      showToast('Credit entry added to Khata ledger.', 'success');
    },
    [currentUser, currentShop, ensureOwnerShop, commit, showToast]
  );

  const recordKhataPayment = useCallback(
    (id: string, amount: number, note?: string) => {
      if (amount <= 0) return;
      commit((prev) => ({
        ...prev,
        khata: prev.khata.map((k) => {
          if (k.id !== id) return k;
          const remaining = Math.max(0, k.amountOwed - amount);
          return {
            ...k,
            amountOwed: remaining,
            lastPaymentDate: new Date().toISOString(),
            payments: [
              { id: generateId('pay'), amount, date: new Date().toISOString(), note: note || 'Cash received' },
              ...k.payments,
            ],
          };
        }),
      }));
      showToast(`Recorded PKR ${amount.toLocaleString('en-PK')} payment.`, 'success');
    },
    [commit, showToast]
  );

  const updateKhataEntry = useCallback(
    (id: string, updates: Partial<KhataEntry>) => {
      commit((prev) => ({
        ...prev,
        khata: prev.khata.map((k) => (k.id === id ? { ...k, ...updates } : k)),
      }));
      showToast('Khata entry updated.', 'success');
    },
    [commit, showToast]
  );

  const deleteKhataEntry = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, khata: prev.khata.filter((k) => k.id !== id) }));
      showToast('Khata entry removed.', 'info');
    },
    [commit, showToast]
  );

  const addLoyaltyCustomer = useCallback(
    (payload: { customerName: string; phone: string; totalOrders: number; totalSpent: number; lastVisitDate: string; notes?: string }) => {
      if (!currentUser) return;
      const shop = currentShop || ensureOwnerShop();
      if (!shop) return;
      const created: LoyaltyCustomer = {
        id: generateId('loy'),
        ownerId: currentUser.id,
        shopId: shop.id,
        ...payload,
      };
      commit((prev) => ({ ...prev, loyalty: [created, ...prev.loyalty] }));
      showToast('Regular customer added.', 'success');
    },
    [currentUser, currentShop, ensureOwnerShop, commit, showToast]
  );

  const logLoyaltyVisit = useCallback(
    (id: string, purchaseAmount: number) => {
      commit((prev) => ({
        ...prev,
        loyalty: prev.loyalty.map((l) =>
          l.id === id
            ? {
                ...l,
                totalOrders: l.totalOrders + 1,
                totalSpent: l.totalSpent + Math.max(0, purchaseAmount),
                lastVisitDate: new Date().toISOString(),
              }
            : l
        ),
      }));
      showToast('Customer visit logged.', 'success');
    },
    [commit, showToast]
  );

  const deleteLoyaltyCustomer = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, loyalty: prev.loyalty.filter((l) => l.id !== id) }));
      showToast('Customer removed from loyalty tracker.', 'info');
    },
    [commit, showToast]
  );

  const updateShopRewardRule = useCallback(
    (rule: RewardRule) => {
      if (!currentShop) return;
      commit((prev) => ({
        ...prev,
        shops: prev.shops.map((s) => (s.id === currentShop.id ? { ...s, rewardRule: rule } : s)),
      }));
      showToast('Promotion reward rule saved.', 'success');
    },
    [currentShop, commit, showToast]
  );

  const reviewRewardClaim = useCallback(
    (claimId: string, decision: 'approved' | 'rejected') => {
      const claim = state.rewardClaims.find((c) => c.id === claimId);
      if (!claim) return;
      commit((prev) => ({
        ...prev,
        rewardClaims: prev.rewardClaims.map((c) =>
          c.id === claimId ? { ...c, status: decision, reviewedAt: new Date().toISOString() } : c
        ),
        users:
          decision === 'approved'
            ? prev.users.map((u) =>
                u.id === claim.customerId
                  ? { ...u, walletBalance: u.walletBalance + claim.requestedReward }
                  : u
              )
            : prev.users,
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'user',
            recipientUserId: claim.customerId,
            title: decision === 'approved' ? 'Cashback Approved!' : 'Reward Claim Declined',
            message:
              decision === 'approved'
                ? `${claim.shopName} approved PKR ${claim.requestedReward} cashback. It is now in your wallet!`
                : `${claim.shopName} could not verify your reward claim of PKR ${claim.purchaseAmount}.`,
            type: 'reward',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast(decision === 'approved' ? 'Cashback credited to customer wallet!' : 'Claim declined.', 'success');
    },
    [state.rewardClaims, commit, showToast]
  );

  const submitBannerAd = useCallback(
    (payload: {
      title: string;
      subtitle: string;
      imageUrl: string;
      city: string;
      village: string;
      plan: AdPlanKey;
      transactionId: string;
      screenshotUrl?: string;
    }) => {
      if (!currentUser) return;
      const shop = currentShop || ensureOwnerShop();
      if (!shop) return;
      const price =
        payload.plan === 'weekly'
          ? state.settings.adWeeklyPrice
          : payload.plan === 'biweekly'
            ? state.settings.adBiweeklyPrice
            : state.settings.adMonthlyPrice;
      const ad: BannerAd = {
        id: generateId('ad'),
        ownerId: currentUser.id,
        shopId: shop.id,
        shopName: shop.name,
        title: payload.title.trim(),
        subtitle: payload.subtitle.trim(),
        imageUrl: payload.imageUrl,
        city: payload.city,
        village: payload.village,
        plan: payload.plan,
        price,
        transactionId: payload.transactionId.trim(),
        screenshotUrl: payload.screenshotUrl,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        bannerAds: [ad, ...prev.bannerAds],
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'admin',
            title: 'Paid Banner Ad Pending',
            message: `${shop.name} submitted a ${payload.plan} banner ad (PKR ${price}, Tx: ${ad.transactionId}).`,
            type: 'ad',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast('Banner ad submitted for Admin approval!', 'success');
    },
    [currentUser, currentShop, ensureOwnerShop, state.settings, commit, showToast]
  );

  const updateShopProfile = useCallback(
    (updates: Partial<Shop>) => {
      if (!currentShop) return;
      const coords =
        updates.city && updates.village
          ? findVillageCoords(updates.city, updates.village)
          : { lat: currentShop.lat, lng: currentShop.lng };
      commit((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.id === currentShop.id ? { ...s, ...updates, lat: coords.lat, lng: coords.lng } : s
        ),
      }));
      showToast('Shop profile updated.', 'success');
    },
    [currentShop, commit, showToast]
  );

  // --- ADMIN PANEL ---
  const reviewSubscription = useCallback(
    (subId: string, decision: 'approved' | 'rejected') => {
      const sub = state.subscriptions.find((s) => s.id === subId);
      if (!sub) return;
      const expires = new Date();
      expires.setDate(expires.getDate() + 30);
      commit((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === subId
            ? {
                ...s,
                status: decision,
                reviewedAt: new Date().toISOString(),
                expiresAt: decision === 'approved' ? expires.toISOString() : undefined,
              }
            : s
        ),
        shops:
          decision === 'approved'
            ? prev.shops.map((sh) => (sh.ownerId === sub.ownerId ? { ...sh, verified: true } : sh))
            : prev.shops,
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'user',
            recipientUserId: sub.ownerId,
            title: decision === 'approved' ? 'Owner Dashboard Unlocked!' : 'Subscription Payment Rejected',
            message:
              decision === 'approved'
                ? 'Admin approved your PKR 999 monthly plan. All Owner tools are now unlocked.'
                : 'Your Easypaisa proof could not be verified. Please contact support or resubmit.',
            type: 'subscription',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast(decision === 'approved' ? 'Owner dashboard unlocked!' : 'Subscription rejected.', 'success');
    },
    [state.subscriptions, commit, showToast]
  );

  const reviewBannerAd = useCallback(
    (adId: string, decision: 'approved' | 'rejected') => {
      const ad = state.bannerAds.find((a) => a.id === adId);
      if (!ad) return;
      const days = ad.plan === 'weekly' ? 7 : ad.plan === 'biweekly' ? 14 : 30;
      const expires = new Date();
      expires.setDate(expires.getDate() + days);
      commit((prev) => ({
        ...prev,
        bannerAds: prev.bannerAds.map((a) =>
          a.id === adId
            ? { ...a, status: decision, expiresAt: decision === 'approved' ? expires.toISOString() : undefined }
            : a
        ),
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'user',
            recipientUserId: ad.ownerId,
            title: decision === 'approved' ? 'Banner Ad is Live!' : 'Banner Ad Rejected',
            message:
              decision === 'approved'
                ? `Your ad "${ad.title}" is now live on the Customer Marketplace banner.`
                : `Your banner ad "${ad.title}" was declined by Admin.`,
            type: 'ad',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast(decision === 'approved' ? 'Ad published to Customer Banner!' : 'Ad rejected.', 'success');
    },
    [state.bannerAds, commit, showToast]
  );

  const reviewPasswordReset = useCallback(
    (resetId: string, decision: 'approved' | 'rejected') => {
      commit((prev) => ({
        ...prev,
        passwordResets: prev.passwordResets.map((r) =>
          r.id === resetId ? { ...r, status: decision, reviewedAt: new Date().toISOString() } : r
        ),
      }));
      showToast(
        decision === 'approved' ? 'Password reset approved! User can now set a new password.' : 'Request rejected.',
        'success'
      );
    },
    [commit, showToast]
  );

  const reviewWithdrawal = useCallback(
    (withdrawalId: string, decision: 'paid' | 'rejected') => {
      const wd = state.withdrawals.find((w) => w.id === withdrawalId);
      if (!wd) return;
      commit((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? { ...w, status: decision, reviewedAt: new Date().toISOString() } : w
        ),
        users:
          decision === 'rejected'
            ? prev.users.map((u) =>
                u.id === wd.customerId ? { ...u, walletBalance: u.walletBalance + wd.amount } : u
              )
            : prev.users,
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: 'user',
            recipientUserId: wd.customerId,
            title: decision === 'paid' ? 'Withdrawal Paid!' : 'Withdrawal Refunded',
            message:
              decision === 'paid'
                ? `PKR ${wd.amount} has been sent to your ${wd.method} account (${wd.accountNumber}).`
                : `Your withdrawal of PKR ${wd.amount} was declined and refunded to your wallet.`,
            type: 'reward',
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast(decision === 'paid' ? 'Withdrawal marked as paid.' : 'Withdrawal declined & refunded.', 'success');
    },
    [state.withdrawals, commit, showToast]
  );

  const updatePlatformSettings = useCallback(
    (updates: Partial<PlatformSettings>) => {
      commit((prev) => ({ ...prev, settings: { ...prev.settings, ...updates } }));
      showToast('Platform settings saved.', 'success');
    },
    [commit, showToast]
  );

  const adminDeleteBannerAd = useCallback(
    (adId: string) => {
      commit((prev) => ({
        ...prev,
        bannerAds: prev.bannerAds.filter((a) => a.id !== adId),
      }));
      showToast('Banner ad deleted.', 'info');
    },
    [commit, showToast]
  );

  const adminDeleteOrder = useCallback(
    (orderId: string) => {
      commit((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId),
      }));
      showToast('Order removed.', 'info');
    },
    [commit, showToast]
  );

  const adminToggleShopVerified = useCallback(
    (shopId: string) => {
      commit((prev) => ({
        ...prev,
        shops: prev.shops.map((s) => (s.id === shopId ? { ...s, verified: !s.verified } : s)),
      }));
      showToast('Shop verification status updated.', 'success');
    },
    [commit, showToast]
  );

  const adminDeleteShop = useCallback(
    (shopId: string) => {
      commit((prev) => ({
        ...prev,
        shops: prev.shops.filter((s) => s.id !== shopId),
        products: prev.products.filter((p) => p.shopId !== shopId),
      }));
      showToast('Shop and its listings removed.', 'info');
    },
    [commit, showToast]
  );

  const adminToggleUserVerified = useCallback(
    (userId: string) => {
      commit((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, verified: !u.verified } : u)),
      }));
      showToast('User verification status updated.', 'success');
    },
    [commit, showToast]
  );

  const adminUpdateUserWallet = useCallback(
    (userId: string, balance: number) => {
      const safeBalance = Math.max(0, Math.round(balance));
      commit((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, walletBalance: safeBalance } : u)),
      }));
      showToast(`Wallet updated to PKR ${safeBalance.toLocaleString('en-PK')}.`, 'success');
    },
    [commit, showToast]
  );

  const adminDeleteUser = useCallback(
    (userId: string) => {
      commit((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      }));
      showToast('User account deleted.', 'info');
    },
    [commit, showToast]
  );

  const adminDeleteProductComment = useCallback(
    (productId: string, commentId: string) => {
      commit((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        ),
      }));
      showToast('Review comment deleted.', 'info');
    },
    [commit, showToast]
  );

  const adminBroadcastNotification = useCallback(
    (payload: {
      title: string;
      message: string;
      recipientRole: 'customer' | 'owner';
      city?: string;
      village?: string;
    }) => {
      if (!payload.title.trim() || !payload.message.trim()) return;
      commit((prev) => ({
        ...prev,
        notifications: [
          {
            id: generateId('notif'),
            recipientRole: payload.recipientRole,
            title: payload.title.trim(),
            message: payload.message.trim(),
            type: 'alert',
            city: payload.city || undefined,
            village: payload.village || undefined,
            readBy: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      showToast(`Notification sent to all ${payload.recipientRole}s.`, 'success');
    },
    [commit, showToast]
  );

  const adminDeleteNotification = useCallback(
    (notificationId: string) => {
      commit((prev) => ({
        ...prev,
        notifications: prev.notifications.filter((n) => n.id !== notificationId),
      }));
      showToast('Notification deleted.', 'info');
    },
    [commit, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        state,
        currentUser,
        currentShop,
        isOwnerUnlocked,
        ownerSubscriptionStatus,
        syncStatus,
        selectedCity,
        selectedVillage,
        setSelectedLocation,
        toasts,
        showToast,
        dismissToast,
        login,
        register,
        verifyAccountCode,
        requestPasswordReset,
        checkResetApproval,
        completePasswordReset,
        logout,
        updateCurrentUserProfile,
        toggleLikeProduct,
        addProductComment,
        replyToProductComment,
        placePickupOrder,
        markNotificationRead,
        markAllNotificationsRead,
        submitRewardClaim,
        submitWithdrawalRequest,
        ensureOwnerShop,
        submitSubscriptionRequest,
        addProductListing,
        deleteProductListing,
        updateOrderStatus,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        addKhataEntry,
        recordKhataPayment,
        updateKhataEntry,
        deleteKhataEntry,
        addLoyaltyCustomer,
        logLoyaltyVisit,
        deleteLoyaltyCustomer,
        updateShopRewardRule,
        reviewRewardClaim,
        submitBannerAd,
        updateShopProfile,
        reviewSubscription,
        reviewBannerAd,
        reviewPasswordReset,
        reviewWithdrawal,
        updatePlatformSettings,
        adminDeleteBannerAd,
        adminDeleteOrder,
        adminToggleShopVerified,
        adminDeleteShop,
        adminToggleUserVerified,
        adminUpdateUserWallet,
        adminDeleteUser,
        adminDeleteProductComment,
        adminBroadcastNotification,
        adminDeleteNotification,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
