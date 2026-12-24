import React, { useMemo, useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  LayoutDashboard,
  CheckSquare,
  Package,
  ShoppingBag,
  Store,
  Users,
  Boxes,
  Gift,
  Bell,
  Settings,
  ArrowLeft,
  Menu,
  X,
  Search,
  Trash2,
  Check,
  XCircle,
  Send,
  ShieldCheck,
  MessageSquare,
  BookOpen,
  HeartHandshake,
  AlertTriangle,
  Wallet,
  ExternalLink,
} from 'lucide-react';
import { AdminTab, MainCategory, OrderStatus } from '../types/marketplace';
import { useStore } from '../context/StoreContext';
import { CITIES } from '../data/locations';
import {
  categoryLabel,
  daysSince,
  daysUntil,
  formatDateShort,
  formatPKR,
  formatTimeAgo,
  verifyPassword,
} from '../lib/helpers';
import { SafeImage, EmptyState } from './BrandUI';

const ADMIN_SESSION_KEY = 'tata_admin_unlocked_v1';
const ADMIN_LOCK_SALT = 'tata_admin_lock_v1';
const ADMIN_LOCK_HASH = '853386412de779256916640728f410826c8b29cc39f9d38bf706552d7cdf09ed';

interface AdminPanelProps {
  onBackToMarketplace: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBackToMarketplace }) => {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setAuthError('Enter password to unlock.');
      return;
    }
    setChecking(true);
    setAuthError('');
    const ok = await verifyPassword(password, ADMIN_LOCK_SALT, ADMIN_LOCK_HASH);
    setChecking(false);
    if (!ok) {
      setAuthError('Incorrect password. Access denied.');
      setPassword('');
      return;
    }
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } catch {
      // ignore sessionStorage errors
    }
    setPassword('');
    setUnlocked(true);
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    setUnlocked(false);
    setPassword('');
    setAuthError('');
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#F6F8F6] text-[#11181C] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm bg-white border border-[#DFE5E1] rounded-2xl p-7 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#E8F3EE] text-[#065F46] flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5" />
          </div>

          <h1 className="font-display text-2xl font-bold text-center text-[#11181C]">
            Tata Admin Panel
          </h1>
          <p className="text-sm text-[#52605A] text-center mt-1 mb-6">
            Enter password to continue
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label htmlFor="tata-admin-pw" className="block text-xs font-medium text-[#52605A] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="tata-admin-pw"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Enter admin password"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46] focus:border-[#065F46]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52605A] hover:text-[#11181C] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {authError && (
                <p className="text-xs font-medium text-[#B91C1C] mt-2" role="alert">
                  {authError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={checking}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {checking ? 'Checking...' : 'Unlock'}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToMarketplace}
            className="w-full mt-4 py-2 text-xs font-medium text-[#52605A] hover:text-[#11181C] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Marketplace
          </button>
        </div>
      </div>
    );
  }

  return <AdminConsole onLock={handleLock} onBackToMarketplace={onBackToMarketplace} />;
};

const AdminConsole: React.FC<{ onLock: () => void; onBackToMarketplace: () => void }> = ({
  onLock,
  onBackToMarketplace,
}) => {
  const {
    state,
    reviewSubscription,
    reviewBannerAd,
    reviewPasswordReset,
    reviewWithdrawal,
    reviewRewardClaim,
    updatePlatformSettings,
    updateOrderStatus,
    deleteProductListing,
    updateInventoryItem,
    deleteInventoryItem,
    recordKhataPayment,
    deleteKhataEntry,
    deleteLoyaltyCustomer,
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
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Filters & local sub-tab states
  const [approvalFilter, setApprovalFilter] = useState<'subscriptions' | 'ads' | 'resets'>('subscriptions');
  const [ownerToolFilter, setOwnerToolFilter] = useState<'inventory' | 'khata' | 'loyalty'>('inventory');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [listingSearch, setListingSearch] = useState('');
  const [listingCategoryFilter, setListingCategoryFilter] = useState<'all' | MainCategory>('all');
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [editingWallet, setEditingWallet] = useState<{ userId: string; value: string } | null>(null);
  const [khataPayDraft, setKhataPayDraft] = useState<{ id: string; amount: string } | null>(null);

  // Broadcast form
  const [bcRole, setBcRole] = useState<'customer' | 'owner'>('customer');
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');
  const [bcCity, setBcCity] = useState('');
  const [bcVillage, setBcVillage] = useState('');

  // Settings form
  const [settingsForm, setSettingsForm] = useState(() => ({ ...state.settings }));

  // Live counts
  const pendingSubs = state.subscriptions.filter((s) => s.status === 'pending');
  const pendingAds = state.bannerAds.filter((a) => a.status === 'pending');
  const pendingResets = state.passwordResets.filter((r) => r.status === 'pending');
  const pendingClaims = state.rewardClaims.filter((c) => c.status === 'pending');
  const pendingWithdrawals = state.withdrawals.filter((w) => w.status === 'pending');
  const totalApprovalsPending = pendingSubs.length + pendingAds.length + pendingResets.length;
  const totalRewardsPending = pendingClaims.length + pendingWithdrawals.length;

  const totalKhataOwed = useMemo(
    () => state.khata.reduce((sum, k) => sum + (k.amountOwed || 0), 0),
    [state.khata]
  );
  const totalApprovedRevenue = useMemo(
    () =>
      state.subscriptions
        .filter((s) => s.status === 'approved')
        .reduce((sum, s) => sum + s.amount, 0) +
      state.bannerAds
        .filter((a) => a.status === 'approved' && !a.isPlatformDefault)
        .reduce((sum, a) => sum + a.price, 0),
    [state.subscriptions, state.bannerAds]
  );
  const totalOrdersGMV = useMemo(
    () => state.orders.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + o.totalPrice, 0),
    [state.orders]
  );

  const navItems: { key: AdminTab; label: string; Icon: React.FC<{ className?: string }>; count?: number }[] = [
    { key: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { key: 'approvals', label: 'Approvals', Icon: CheckSquare, count: totalApprovalsPending || undefined },
    { key: 'orders', label: 'Orders', Icon: Package, count: state.orders.filter((o) => o.status === 'pending').length || undefined },
    { key: 'listings', label: 'Listings & Reviews', Icon: ShoppingBag },
    { key: 'shops', label: 'Shops', Icon: Store },
    { key: 'users', label: 'Users', Icon: Users },
    { key: 'owner_tools', label: 'Owner Tools', Icon: Boxes },
    { key: 'rewards', label: 'Rewards & Payouts', Icon: Gift, count: totalRewardsPending || undefined },
    { key: 'notifications', label: 'Notifications', Icon: Bell },
    { key: 'settings', label: 'Settings', Icon: Settings },
  ];

  const activeLabel = navItems.find((i) => i.key === tab)?.label || 'Overview';

  const requestConfirmOrRun = (key: string, action: () => void) => {
    if (confirmDeleteKey === key) {
      action();
      setConfirmDeleteKey(null);
    } else {
      setConfirmDeleteKey(key);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.shopName.toLowerCase().includes(q) ||
        o.productTitle.toLowerCase().includes(q)
      );
    });
  }, [state.orders, orderSearch, orderStatusFilter]);

  const filteredProducts = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return state.products.filter((p) => {
      if (listingCategoryFilter !== 'all' && p.category !== listingCategoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.shopName.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
      );
    });
  }, [state.products, listingSearch, listingCategoryFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return state.users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.contact.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.village.toLowerCase().includes(q)
      );
    });
  }, [state.users, userSearch, userRoleFilter]);

  const selectedCityObj = CITIES.find((c) => c.name === bcCity);

  const statusTextClass = (status: string) => {
    switch (status) {
      case 'approved':
      case 'ready':
      case 'completed':
      case 'paid':
        return 'text-[#065F46] font-semibold';
      case 'pending':
      case 'preparing':
        return 'text-[#B45309] font-semibold';
      case 'rejected':
      case 'cancelled':
        return 'text-[#B91C1C] font-semibold';
      default:
        return 'text-[#52605A] font-medium';
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-[#DFE5E1] flex items-center justify-between shrink-0">
        <span className="font-display text-lg font-extrabold tracking-tight text-[#065F46] whitespace-nowrap">
          Tata Admin
        </span>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#52605A] hover:bg-[#EEF2EF] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map(({ key, label, Icon, count }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setSidebarOpen(false);
                setConfirmDeleteKey(null);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#E8F3EE] text-[#065F46] font-semibold'
                  : 'text-[#52605A] hover:text-[#11181C] hover:bg-[#F6F8F6]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {count !== undefined && count > 0 && (
                <span className="text-xs font-mono font-semibold text-[#B91C1C] tabular-nums">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#DFE5E1] space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={onBackToMarketplace}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#52605A] hover:text-[#11181C] hover:bg-[#F6F8F6] cursor-pointer whitespace-nowrap"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Marketplace
        </button>
        <button
          type="button"
          onClick={onLock}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer whitespace-nowrap"
        >
          <Lock className="w-3.5 h-3.5" />
          Lock Panel
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#11181C] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-[#DFE5E1] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-[#11181C]/35" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] bg-white h-full border-r border-[#DFE5E1] shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DFE5E1] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#52605A] hover:bg-[#EEF2EF] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#52605A] truncate whitespace-nowrap">
              <span>Admin</span>
              <span className="mx-2 text-[#C7D1CB]">/</span>
              <span className="font-semibold text-[#11181C]">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLock}
              className="px-3.5 py-2 text-xs font-semibold text-[#11181C] border border-[#DFE5E1] hover:bg-[#F6F8F6] rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">
                  Platform Overview
                </h1>
                <p className="text-sm text-[#52605A] mt-1">
                  Full control over customer orders, owner tools, approvals, ads, rewards, and platform settings.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Pending Approvals', value: String(totalApprovalsPending), sub: `${pendingSubs.length} subs · ${pendingAds.length} ads · ${pendingResets.length} resets`, warn: totalApprovalsPending > 0 },
                  { label: 'Approved Revenue', value: formatPKR(totalApprovedRevenue), sub: 'Subscriptions & paid ads' },
                  { label: 'Orders Volume', value: formatPKR(totalOrdersGMV), sub: `${state.orders.length} total pickup orders` },
                  { label: 'Pending Payouts', value: String(totalRewardsPending), sub: `${pendingClaims.length} claims · ${pendingWithdrawals.length} withdrawals`, warn: totalRewardsPending > 0 },
                  { label: 'Registered Users', value: String(state.users.length), sub: `${state.users.filter((u) => u.verified).length} verified` },
                  { label: 'Active Shops', value: String(state.shops.length), sub: `${state.shops.filter((s) => s.verified).length} verified` },
                  { label: 'Live Listings', value: String(state.products.length), sub: `${state.products.filter((p) => p.isDemo).length} sample items` },
                  { label: 'Total Khata Owed', value: formatPKR(totalKhataOwed), sub: `${state.khata.length} credit accounts` },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-[#DFE5E1] rounded-xl p-4">
                    <div className="text-xs font-medium text-[#52605A]">{kpi.label}</div>
                    <div className={`font-mono text-2xl font-bold tabular-nums mt-1 ${kpi.warn ? 'text-[#B91C1C]' : 'text-[#11181C]'}`}>
                      {kpi.value}
                    </div>
                    <div className="text-xs text-[#52605A] mt-1">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* Quick Pending Queue */}
              <section className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EEF2EF] flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#11181C]">
                    Pending Approval Queue
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('approvals')}
                    className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    View all approvals
                  </button>
                </div>

                {totalApprovalsPending === 0 && totalRewardsPending === 0 ? (
                  <div className="px-5 py-8 text-sm text-[#52605A] text-center">
                    All approvals, claims, and payouts are up to date.
                  </div>
                ) : (
                  <div className="divide-y divide-[#EEF2EF]">
                    {pendingSubs.map((s) => (
                      <div key={s.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#52605A]">
                            Subscription · <span className="font-mono">{s.transactionId}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#11181C] truncate">
                            {s.ownerName} — {s.shopName} ({formatPKR(s.amount)})
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => reviewSubscription(s.id, 'approved')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewSubscription(s.id, 'rejected')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                    {pendingAds.map((a) => (
                      <div key={a.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#52605A]">
                            Banner Ad ({a.plan}) · {a.village}, {a.city} · <span className="font-mono">{a.transactionId}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#11181C] truncate">
                            {a.title} — {a.shopName} ({formatPKR(a.price)})
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => reviewBannerAd(a.id, 'approved')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewBannerAd(a.id, 'rejected')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                    {pendingResets.map((r) => (
                      <div key={r.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#52605A]">Password Reset Request</div>
                          <div className="text-sm font-semibold text-[#11181C] truncate">
                            {r.userName || 'Account'} · {r.contact}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => reviewPasswordReset(r.id, 'approved')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewPasswordReset(r.id, 'rejected')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                    {pendingClaims.map((c) => (
                      <div key={c.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#52605A]">Reward Claim · {c.shopName}</div>
                          <div className="text-sm font-semibold text-[#11181C] truncate">
                            {c.customerName} spent {formatPKR(c.purchaseAmount)} → {formatPKR(c.requestedReward)} cashback
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => reviewRewardClaim(c.id, 'approved')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewRewardClaim(c.id, 'rejected')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                    {pendingWithdrawals.map((w) => (
                      <div key={w.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#52605A]">
                            Withdrawal · {w.method} · <span className="font-mono">{w.accountNumber}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#11181C] truncate">
                            {w.customerName} — {formatPKR(w.amount)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => reviewWithdrawal(w.id, 'paid')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                          >
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewWithdrawal(w.id, 'rejected')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Orders Snapshot */}
              <section className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EEF2EF] flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#11181C]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Manage all orders
                  </button>
                </div>
                {state.orders.length === 0 ? (
                  <div className="px-5 py-8 text-sm text-[#52605A] text-center">No orders yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F6F8F6] text-xs text-[#52605A]">
                        <tr>
                          <th className="text-left font-medium px-5 py-2.5">Order</th>
                          <th className="text-left font-medium px-4 py-2.5">Customer</th>
                          <th className="text-left font-medium px-4 py-2.5">Shop</th>
                          <th className="text-right font-medium px-4 py-2.5">Amount</th>
                          <th className="text-left font-medium px-5 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF2EF]">
                        {state.orders.slice(0, 6).map((o) => (
                          <tr key={o.id} className="hover:bg-[#F6F8F6]/60">
                            <td className="px-5 py-3 font-mono text-xs text-[#11181C] whitespace-nowrap">{o.id}</td>
                            <td className="px-4 py-3 text-[#11181C] whitespace-nowrap">{o.customerName}</td>
                            <td className="px-4 py-3 text-[#52605A] whitespace-nowrap">{o.shopName}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">{formatPKR(o.totalPrice)}</td>
                            <td className={`px-5 py-3 text-xs capitalize whitespace-nowrap ${statusTextClass(o.status)}`}>{o.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* APPROVALS (SUBSCRIPTIONS, BANNER ADS, PASSWORD RESETS) */}
          {tab === 'approvals' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#11181C]">Approvals</h1>
                  <p className="text-sm text-[#52605A] mt-0.5">
                    Approve or reject owner subscriptions, banner ads, and password reset requests.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 p-1 bg-[#EEF2EF] rounded-lg">
                  {[
                    { key: 'subscriptions' as const, label: `Subscriptions (${pendingSubs.length})` },
                    { key: 'ads' as const, label: `Banner Ads (${pendingAds.length})` },
                    { key: 'resets' as const, label: `Resets (${pendingResets.length})` },
                  ].map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setApprovalFilter(s.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        approvalFilter === s.key ? 'bg-white text-[#11181C] shadow-sm font-semibold' : 'text-[#52605A] hover:text-[#11181C]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {approvalFilter === 'subscriptions' && (
                state.subscriptions.length === 0 ? (
                  <EmptyState title="No subscription requests" description="Owner monthly Easypaisa payment proofs will appear here for approval." />
                ) : (
                  <div className="space-y-3">
                    {state.subscriptions.map((sub) => (
                      <div key={sub.id} className="bg-white border border-[#DFE5E1] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="text-xs text-[#52605A]">
                            <span>{sub.planName}</span>
                            <span className="mx-1.5">·</span>
                            <span className={statusTextClass(sub.status)}>{sub.status.toUpperCase()}</span>
                            <span className="mx-1.5">·</span>
                            <span>{formatTimeAgo(sub.createdAt)}</span>
                          </div>
                          <h3 className="font-display text-base font-bold text-[#11181C]">
                            {sub.ownerName} — {sub.shopName}
                          </h3>
                          <div className="text-xs text-[#52605A] space-x-2">
                            <span>{sub.ownerContact}</span>
                            <span>·</span>
                            <span className="font-mono text-[#11181C] font-semibold">Tx: {sub.transactionId}</span>
                            <span>·</span>
                            <span className="font-mono tabular-nums font-semibold">{formatPKR(sub.amount)}</span>
                          </div>
                          {sub.expiresAt && (
                            <div className="text-xs text-[#52605A]">
                              Expires: {formatDateShort(sub.expiresAt)}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {sub.screenshotUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewImage({ url: sub.screenshotUrl!, title: `Payment Proof — ${sub.transactionId}` })}
                              className="px-3 py-2 text-xs font-medium border border-[#DFE5E1] hover:bg-[#F6F8F6] rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              View Proof
                            </button>
                          )}
                          {sub.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => reviewSubscription(sub.id, 'approved')}
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}
                          {sub.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => reviewSubscription(sub.id, 'rejected')}
                              className="px-3.5 py-2 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {approvalFilter === 'ads' && (
                state.bannerAds.length === 0 ? (
                  <EmptyState title="No banner ads" description="Paid banner ads submitted by shop owners will appear here." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {state.bannerAds.map((ad) => (
                      <div key={ad.id} className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden flex flex-col">
                        <div className="aspect-[16/8] bg-[#EEF2EF] relative">
                          <SafeImage src={ad.imageUrl} alt={ad.title} fallbackLabel={ad.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-4 flex-1 flex flex-col gap-2">
                          <div className="text-xs text-[#52605A]">
                            <span className={statusTextClass(ad.status)}>{ad.status.toUpperCase()}</span>
                            <span className="mx-1.5">·</span>
                            <span>{ad.plan}</span>
                            <span className="mx-1.5">·</span>
                            <span className="font-mono tabular-nums">{formatPKR(ad.price)}</span>
                            {ad.isPlatformDefault && (
                              <>
                                <span className="mx-1.5">·</span>
                                <span>Default</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display text-base font-bold text-[#11181C]">{ad.title}</h3>
                          <p className="text-xs text-[#52605A]">{ad.subtitle}</p>
                          <div className="text-xs text-[#52605A]">
                            {ad.shopName} · {ad.village}, {ad.city} · <span className="font-mono">Tx: {ad.transactionId}</span>
                          </div>
                          <div className="mt-auto pt-3 flex flex-wrap items-center gap-2 border-t border-[#EEF2EF]">
                            {ad.screenshotUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewImage({ url: ad.screenshotUrl!, title: `Ad Proof — ${ad.transactionId}` })}
                                className="px-2.5 py-1.5 text-xs font-medium border border-[#DFE5E1] hover:bg-[#F6F8F6] rounded-lg cursor-pointer"
                              >
                                Proof
                              </button>
                            )}
                            {ad.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => reviewBannerAd(ad.id, 'approved')}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {ad.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => reviewBannerAd(ad.id, 'rejected')}
                                className="px-3 py-1.5 text-xs font-semibold text-[#B45309] border border-[#DFE5E1] hover:bg-[#FFFBEB] rounded-lg cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => requestConfirmOrRun(`ad:${ad.id}`, () => adminDeleteBannerAd(ad.id))}
                              className="ml-auto px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {confirmDeleteKey === `ad:${ad.id}` ? 'Confirm?' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {approvalFilter === 'resets' && (
                state.passwordResets.length === 0 ? (
                  <EmptyState title="No password reset requests" description="When users tap Forgot Password, their requests appear here for your approval." />
                ) : (
                  <div className="bg-white border border-[#DFE5E1] rounded-xl divide-y divide-[#EEF2EF]">
                    {state.passwordResets.map((r) => (
                      <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#52605A]">
                            <span className={statusTextClass(r.status)}>{r.status.toUpperCase()}</span>
                            <span className="mx-1.5">·</span>
                            <span>{formatTimeAgo(r.createdAt)}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#11181C] mt-0.5">
                            {r.userName || 'Registered User'} — {r.contact}
                          </div>
                        </div>
                        {r.status === 'pending' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => reviewPasswordReset(r.id, 'approved')}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                            >
                              Approve Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewPasswordReset(r.id, 'rejected')}
                              className="px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          )}

          {/* ALL ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">All Pickup Orders</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  View, update status, or remove any customer order across all shops.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-[#52605A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, customer, shop, or item..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <EmptyState title="No matching orders" description="Orders placed by customers will appear here." />
              ) : (
                <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F6F8F6] text-xs text-[#52605A]">
                      <tr>
                        <th className="text-left font-medium px-4 py-3">Order</th>
                        <th className="text-left font-medium px-4 py-3">Customer</th>
                        <th className="text-left font-medium px-4 py-3">Product &amp; Shop</th>
                        <th className="text-right font-medium px-4 py-3">Total</th>
                        <th className="text-left font-medium px-4 py-3">Status</th>
                        <th className="text-right font-medium px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EF]">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-[#F6F8F6]/60">
                          <td className="px-4 py-3 align-top whitespace-nowrap">
                            <div className="font-mono text-xs font-semibold text-[#11181C]">{o.id}</div>
                            <div className="text-xs text-[#52605A]">{formatTimeAgo(o.createdAt)}</div>
                          </td>
                          <td className="px-4 py-3 align-top whitespace-nowrap">
                            <div className="font-medium text-[#11181C]">{o.customerName}</div>
                            <div className="text-xs text-[#52605A]">{o.customerContact}</div>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <div className="font-medium text-[#11181C]">
                              {o.quantity}× {o.productTitle}
                            </div>
                            <div className="text-xs text-[#52605A]">{o.shopName}</div>
                          </td>
                          <td className="px-4 py-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                            {formatPKR(o.totalPrice)}
                          </td>
                          <td className="px-4 py-3 align-top whitespace-nowrap">
                            <select
                              value={o.status}
                              onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                              className={`px-2.5 py-1.5 text-xs bg-white border border-[#DFE5E1] rounded-lg cursor-pointer ${statusTextClass(o.status)}`}
                            >
                              <option value="pending">Pending</option>
                              <option value="preparing">Preparing</option>
                              <option value="ready">Ready</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => requestConfirmOrRun(`ord:${o.id}`, () => adminDeleteOrder(o.id))}
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              {confirmDeleteKey === `ord:${o.id}` ? 'Confirm?' : 'Delete'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* LISTINGS & REVIEWS */}
          {tab === 'listings' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">Listings &amp; Reviews</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  Browse every product, inspect customer reviews, moderate comments, or remove listings.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-[#52605A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={listingSearch}
                    onChange={(e) => setListingSearch(e.target.value)}
                    placeholder="Search title, shop, village, or city..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
                <select
                  value={listingCategoryFilter}
                  onChange={(e) => setListingCategoryFilter(e.target.value as 'all' | MainCategory)}
                  className="px-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg"
                >
                  <option value="all">All Categories</option>
                  <option value="grocery">Grocery &amp; Kiryana</option>
                  <option value="hotel_food">Hotels &amp; Food</option>
                  <option value="cafes">Cafes &amp; Snacks</option>
                </select>
              </div>

              {filteredProducts.length === 0 ? (
                <EmptyState title="No products found" description="Try clearing the search or category filter." />
              ) : (
                <div className="space-y-3">
                  {filteredProducts.map((p) => {
                    const expanded = expandedCommentsId === p.id;
                    return (
                      <div key={p.id} className="bg-white border border-[#DFE5E1] rounded-xl p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EEF2EF] shrink-0">
                            <SafeImage src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs text-[#52605A]">
                              <span>{categoryLabel(p.category)}</span>
                              <span className="mx-1.5">·</span>
                              <span>{p.village}, {p.city}</span>
                              {p.isDemo && (
                                <>
                                  <span className="mx-1.5">·</span>
                                  <span className="text-[#B45309] font-semibold">Sample</span>
                                </>
                              )}
                            </div>
                            <h3 className="font-display text-base font-bold text-[#11181C] truncate">{p.title}</h3>
                            <div className="text-xs text-[#52605A] mt-0.5">
                              {p.shopName} · <span className="font-mono font-semibold text-[#11181C] tabular-nums">{formatPKR(p.price)}</span> · {p.likes.length} likes · {p.comments.length} reviews
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedCommentsId(expanded ? null : p.id)}
                              className="px-3 py-1.5 text-xs font-medium border border-[#DFE5E1] hover:bg-[#F6F8F6] rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Reviews ({p.comments.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => requestConfirmOrRun(`prod:${p.id}`, () => deleteProductListing(p.id))}
                              className="px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              {confirmDeleteKey === `prod:${p.id}` ? 'Confirm?' : 'Delete'}
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <div className="mt-4 pt-4 border-t border-[#EEF2EF] space-y-2.5">
                            {p.comments.length === 0 ? (
                              <p className="text-xs text-[#52605A]">No reviews on this product yet.</p>
                            ) : (
                              p.comments.map((c) => (
                                <div key={c.id} className="flex items-start justify-between gap-3 py-2 border-b border-[#F6F8F6] last:border-b-0">
                                  <div className="min-w-0">
                                    <div className="text-xs text-[#52605A]">
                                      <span className="font-semibold text-[#11181C]">{c.userName}</span>
                                      <span className="mx-1.5">·</span>
                                      <span className="tabular-nums">{c.rating}/5</span>
                                      <span className="mx-1.5">·</span>
                                      <span>{formatTimeAgo(c.createdAt)}</span>
                                    </div>
                                    <p className="text-xs text-[#11181C] mt-1">{c.text}</p>
                                    {c.ownerReply && (
                                      <p className="text-xs text-[#065F46] mt-1">Owner reply: {c.ownerReply}</p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => adminDeleteProductComment(p.id, c.id)}
                                    className="text-xs font-medium text-[#B91C1C] hover:underline shrink-0 cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SHOPS */}
          {tab === 'shops' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">Shops, Hotels &amp; Cafes</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  Verify trusted businesses or remove inactive shops and their listings.
                </p>
              </div>

              {state.shops.length === 0 ? (
                <EmptyState title="No shops registered" description="Registered local businesses will appear here." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {state.shops.map((s) => {
                    const count = state.products.filter((p) => p.shopId === s.id).length;
                    return (
                      <div key={s.id} className="bg-white border border-[#DFE5E1] rounded-xl p-4 flex flex-col gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#EEF2EF] shrink-0">
                            <SafeImage src={s.coverImage} alt={s.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs text-[#52605A]">
                              <span>{categoryLabel(s.category)}</span>
                              <span className="mx-1.5">·</span>
                              <span className={s.verified ? 'text-[#065F46] font-semibold' : 'text-[#B45309] font-semibold'}>
                                {s.verified ? 'Verified' : 'Unverified'}
                              </span>
                            </div>
                            <h3 className="font-display text-base font-bold text-[#11181C] truncate">{s.name}</h3>
                            <p className="text-xs text-[#52605A] mt-0.5">{s.village}, {s.city} · {count} listings · {s.rating.toFixed(1)} rating</p>
                          </div>
                        </div>
                        <div className="text-xs text-[#52605A] flex flex-wrap gap-x-3 gap-y-1">
                          <span>{s.address}</span>
                          {s.phone && <span className="font-mono">{s.phone}</span>}
                        </div>
                        <div className="pt-3 border-t border-[#EEF2EF] flex items-center gap-2 mt-auto">
                          <button
                            type="button"
                            onClick={() => adminToggleShopVerified(s.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                              s.verified
                                ? 'border border-[#DFE5E1] text-[#11181C] hover:bg-[#F6F8F6]'
                                : 'bg-[#065F46] text-white hover:bg-[#044C38]'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {s.verified ? 'Remove Verification' : 'Verify Shop'}
                          </button>
                          <button
                            type="button"
                            onClick={() => requestConfirmOrRun(`shop:${s.id}`, () => adminDeleteShop(s.id))}
                            className="ml-auto px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            {confirmDeleteKey === `shop:${s.id}` ? 'Confirm Delete?' : 'Delete Shop'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">Users &amp; Accounts</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  Manage customer and shop owner accounts, verification status, and wallet balances.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-[#52605A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, phone, or village..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg"
                >
                  <option value="all">All Roles</option>
                  <option value="customer">Customer</option>
                  <option value="shop_owner">Shop Owner</option>
                  <option value="hotel_owner">Hotel Owner</option>
                  <option value="cafe_owner">Cafe Owner</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F6F8F6] text-xs text-[#52605A]">
                    <tr>
                      <th className="text-left font-medium px-4 py-3">User</th>
                      <th className="text-left font-medium px-4 py-3">Role</th>
                      <th className="text-left font-medium px-4 py-3">Location</th>
                      <th className="text-right font-medium px-4 py-3">Wallet</th>
                      <th className="text-left font-medium px-4 py-3">Status</th>
                      <th className="text-right font-medium px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2EF]">
                    {filteredUsers.map((u) => {
                      const isEditing = editingWallet?.userId === u.id;
                      const isPrimaryAdmin = u.contact.toLowerCase() === state.settings.adminEmail.toLowerCase();
                      return (
                        <tr key={u.id} className="hover:bg-[#F6F8F6]/60">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="font-medium text-[#11181C]">{u.firstName} {u.lastName}</div>
                            <div className="text-xs text-[#52605A]">{u.contact}</div>
                          </td>
                          <td className="px-4 py-3 text-xs capitalize text-[#52605A] whitespace-nowrap">
                            {u.role.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#52605A] whitespace-nowrap">
                            {u.village}, {u.city}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {isEditing ? (
                              <div className="inline-flex items-center gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  value={editingWallet.value}
                                  onChange={(e) => setEditingWallet({ userId: u.id, value: e.target.value })}
                                  className="w-24 px-2 py-1 text-xs font-mono border border-[#DFE5E1] rounded text-right"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    adminUpdateUserWallet(u.id, Number(editingWallet.value) || 0);
                                    setEditingWallet(null);
                                  }}
                                  className="px-2 py-1 text-xs font-semibold text-white bg-[#065F46] rounded cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingWallet(null)}
                                  className="px-1.5 py-1 text-xs text-[#52605A] cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEditingWallet({ userId: u.id, value: String(u.walletBalance) })}
                                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#11181C] hover:text-[#065F46] tabular-nums cursor-pointer"
                                title="Edit wallet balance"
                              >
                                <Wallet className="w-3 h-3 opacity-60" />
                                {formatPKR(u.walletBalance)}
                              </button>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs whitespace-nowrap">
                            <span className={u.verified ? 'text-[#065F46] font-semibold' : 'text-[#B45309] font-semibold'}>
                              {u.verified ? 'Verified' : 'Unverified'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => adminToggleUserVerified(u.id)}
                              className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer"
                            >
                              {u.verified ? 'Unverify' : 'Verify'}
                            </button>
                            {!isPrimaryAdmin && (
                              <button
                                type="button"
                                onClick={() => requestConfirmOrRun(`usr:${u.id}`, () => adminDeleteUser(u.id))}
                                className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                              >
                                {confirmDeleteKey === `usr:${u.id}` ? 'Confirm?' : 'Delete'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* OWNER TOOLS OVERSIGHT (INVENTORY, KHATA, LOYALTY) */}
          {tab === 'owner_tools' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#11181C]">Owner Tools Oversight</h1>
                  <p className="text-sm text-[#52605A] mt-0.5">
                    Inspect and manage Inventory, Khata credit ledger, and Loyalty customers across all shops.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 p-1 bg-[#EEF2EF] rounded-lg">
                  {[
                    { key: 'inventory' as const, label: `Inventory (${state.inventory.length})` },
                    { key: 'khata' as const, label: `Khata (${state.khata.length})` },
                    { key: 'loyalty' as const, label: `Loyalty (${state.loyalty.length})` },
                  ].map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setOwnerToolFilter(s.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        ownerToolFilter === s.key ? 'bg-white text-[#11181C] shadow-sm font-semibold' : 'text-[#52605A] hover:text-[#11181C]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {ownerToolFilter === 'inventory' && (
                state.inventory.length === 0 ? (
                  <EmptyState title="No inventory items" description="Stock records added by shop owners will appear here." />
                ) : (
                  <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F6F8F6] text-xs text-[#52605A]">
                        <tr>
                          <th className="text-left font-medium px-4 py-3">Item</th>
                          <th className="text-left font-medium px-4 py-3">Shop</th>
                          <th className="text-right font-medium px-4 py-3">Qty</th>
                          <th className="text-left font-medium px-4 py-3">Expiry</th>
                          <th className="text-right font-medium px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF2EF]">
                        {state.inventory.map((item) => {
                          const shop = state.shops.find((s) => s.id === item.shopId);
                          const expDays = daysUntil(item.expiryDate);
                          const isLow = item.quantity <= item.lowStockThreshold;
                          return (
                            <tr key={item.id} className="hover:bg-[#F6F8F6]/60">
                              <td className="px-4 py-3">
                                <div className="font-medium text-[#11181C]">{item.name}</div>
                                <div className="text-xs text-[#52605A]">{item.category} · {formatPKR(item.price)}</div>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#52605A] whitespace-nowrap">{shop?.name || item.shopId}</td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2 font-mono tabular-nums">
                                  <button
                                    type="button"
                                    onClick={() => updateInventoryItem(item.id, { quantity: Math.max(0, item.quantity - 1) })}
                                    className="w-6 h-6 rounded border border-[#DFE5E1] hover:bg-[#EEF2EF] cursor-pointer"
                                  >
                                    -
                                  </button>
                                  <span className={isLow ? 'text-[#B91C1C] font-semibold' : ''}>{item.quantity} {item.unit}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateInventoryItem(item.id, { quantity: item.quantity + 1 })}
                                    className="w-6 h-6 rounded border border-[#DFE5E1] hover:bg-[#EEF2EF] cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs whitespace-nowrap">
                                <span className={expDays <= 30 ? 'text-[#B91C1C] font-semibold inline-flex items-center gap-1' : 'text-[#52605A]'}>
                                  {expDays <= 30 && <AlertTriangle className="w-3.5 h-3.5" />}
                                  {formatDateShort(item.expiryDate)} ({expDays <= 0 ? 'Expired' : `${expDays}d`})
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => requestConfirmOrRun(`inv:${item.id}`, () => deleteInventoryItem(item.id))}
                                  className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                                >
                                  {confirmDeleteKey === `inv:${item.id}` ? 'Confirm?' : 'Delete'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {ownerToolFilter === 'khata' && (
                state.khata.length === 0 ? (
                  <EmptyState title="No Khata entries" description="Customer credit ledgers recorded by owners appear here." />
                ) : (
                  <div className="space-y-3">
                    {state.khata.map((k) => {
                      const shop = state.shops.find((s) => s.id === k.shopId);
                      const daysIdle = daysSince(k.lastPaymentDate);
                      const overdue = k.amountOwed > 0 && daysIdle >= 7;
                      const paying = khataPayDraft?.id === k.id;
                      return (
                        <div key={k.id} className="bg-white border border-[#DFE5E1] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-0.5 min-w-0">
                            <div className="text-xs text-[#52605A] flex flex-wrap items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-[#065F46]" />
                              <span>{shop?.name || k.shopId}</span>
                              <span>·</span>
                              <span className="font-mono">{k.whatsapp}</span>
                              {overdue && (
                                <>
                                  <span>·</span>
                                  <span className="text-[#B91C1C] font-semibold">Overdue ({daysIdle}d)</span>
                                </>
                              )}
                            </div>
                            <div className="font-display text-base font-bold text-[#11181C]">{k.customerName}</div>
                            <div className="text-xs text-[#52605A]">{k.note}</div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <div className="text-right">
                              <div className="font-mono text-base font-bold tabular-nums text-[#11181C]">{formatPKR(k.amountOwed)}</div>
                              <div className="text-[11px] text-[#52605A] tabular-nums">of {formatPKR(k.originalAmount)}</div>
                            </div>
                            {paying ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  value={khataPayDraft.amount}
                                  onChange={(e) => setKhataPayDraft({ id: k.id, amount: e.target.value })}
                                  placeholder="PKR"
                                  className="w-24 px-2 py-1.5 text-xs font-mono border border-[#DFE5E1] rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    recordKhataPayment(k.id, Number(khataPayDraft.amount) || 0, 'Recorded by Admin');
                                    setKhataPayDraft(null);
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#065F46] rounded-lg cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              k.amountOwed > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setKhataPayDraft({ id: k.id, amount: '' })}
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer whitespace-nowrap"
                                >
                                  Record Payment
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              onClick={() => requestConfirmOrRun(`kh:${k.id}`, () => deleteKhataEntry(k.id))}
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              {confirmDeleteKey === `kh:${k.id}` ? 'Confirm?' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {ownerToolFilter === 'loyalty' && (
                state.loyalty.length === 0 ? (
                  <EmptyState title="No loyalty customers" description="Regular buyers tracked by owners appear here." />
                ) : (
                  <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F6F8F6] text-xs text-[#52605A]">
                        <tr>
                          <th className="text-left font-medium px-4 py-3">Customer</th>
                          <th className="text-left font-medium px-4 py-3">Shop</th>
                          <th className="text-right font-medium px-4 py-3">Orders</th>
                          <th className="text-right font-medium px-4 py-3">Total Spent</th>
                          <th className="text-left font-medium px-4 py-3">Last Visit</th>
                          <th className="text-right font-medium px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF2EF]">
                        {state.loyalty.map((l) => {
                          const shop = state.shops.find((s) => s.id === l.shopId);
                          const inactiveDays = daysSince(l.lastVisitDate);
                          return (
                            <tr key={l.id} className="hover:bg-[#F6F8F6]/60">
                              <td className="px-4 py-3">
                                <div className="font-medium text-[#11181C] flex items-center gap-1.5">
                                  <HeartHandshake className="w-3.5 h-3.5 text-[#065F46]" />
                                  {l.customerName}
                                </div>
                                <div className="text-xs font-mono text-[#52605A]">{l.phone}</div>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#52605A] whitespace-nowrap">{shop?.name || l.shopId}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">{l.totalOrders}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">{formatPKR(l.totalSpent)}</td>
                              <td className={`px-4 py-3 text-xs whitespace-nowrap ${inactiveDays >= 7 ? 'text-[#B91C1C] font-semibold' : 'text-[#52605A]'}`}>
                                {inactiveDays}d ago {inactiveDays >= 7 ? '(Inactive)' : ''}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => requestConfirmOrRun(`loy:${l.id}`, () => deleteLoyaltyCustomer(l.id))}
                                  className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                                >
                                  {confirmDeleteKey === `loy:${l.id}` ? 'Confirm?' : 'Delete'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          )}

          {/* REWARDS & WITHDRAWALS */}
          {tab === 'rewards' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">Rewards &amp; Payouts</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  Approve customer cashback claims and settle Easypaisa / JazzCash / Bank withdrawals.
                </p>
              </div>

              <section className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#11181C]">
                  Cashback Reward Claims ({state.rewardClaims.length})
                </h2>
                {state.rewardClaims.length === 0 ? (
                  <EmptyState title="No reward claims" description="Customer cashback requests will appear here." />
                ) : (
                  <div className="bg-white border border-[#DFE5E1] rounded-xl divide-y divide-[#EEF2EF]">
                    {state.rewardClaims.map((c) => (
                      <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#52605A]">
                            <span className={statusTextClass(c.status)}>{c.status.toUpperCase()}</span>
                            <span className="mx-1.5">·</span>
                            <span>{c.shopName}</span>
                            <span className="mx-1.5">·</span>
                            <span>{formatTimeAgo(c.createdAt)}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#11181C] mt-0.5">
                            {c.customerName} spent <span className="font-mono tabular-nums">{formatPKR(c.purchaseAmount)}</span> — claims <span className="font-mono tabular-nums text-[#065F46]">{formatPKR(c.requestedReward)}</span>
                          </div>
                          {c.receiptNote && <div className="text-xs text-[#52605A] mt-0.5">{c.receiptNote}</div>}
                        </div>
                        {c.status === 'pending' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => reviewRewardClaim(c.id, 'approved')}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                            >
                              Approve Cashback
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewRewardClaim(c.id, 'rejected')}
                              className="px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#11181C]">
                  Withdrawal Requests ({state.withdrawals.length})
                </h2>
                {state.withdrawals.length === 0 ? (
                  <EmptyState title="No withdrawal requests" description="Customer wallet payout requests appear here." />
                ) : (
                  <div className="bg-white border border-[#DFE5E1] rounded-xl divide-y divide-[#EEF2EF]">
                    {state.withdrawals.map((w) => (
                      <div key={w.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#52605A]">
                            <span className={statusTextClass(w.status)}>{w.status.toUpperCase()}</span>
                            <span className="mx-1.5">·</span>
                            <span>{w.method}</span>
                            <span className="mx-1.5">·</span>
                            <span>{formatTimeAgo(w.createdAt)}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#11181C] mt-0.5">
                            {w.customerName} — <span className="font-mono tabular-nums">{formatPKR(w.amount)}</span>
                          </div>
                          <div className="text-xs text-[#52605A] font-mono">
                            {w.accountTitle} · {w.accountNumber}
                          </div>
                        </div>
                        {w.status === 'pending' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => reviewWithdrawal(w.id, 'paid')}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewWithdrawal(w.id, 'rejected')}
                              className="px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              Reject &amp; Refund
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* NOTIFICATIONS & BROADCAST */}
          {tab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">Notifications &amp; Broadcast</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  Send instant announcements to all customers or owners, or remove old alerts.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminBroadcastNotification({
                    title: bcTitle,
                    message: bcMessage,
                    recipientRole: bcRole,
                    city: bcCity || undefined,
                    village: bcVillage || undefined,
                  });
                  setBcTitle('');
                  setBcMessage('');
                }}
                className="bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-[#11181C]">Send New Announcement</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Audience</label>
                    <select
                      value={bcRole}
                      onChange={(e) => setBcRole(e.target.value as 'customer' | 'owner')}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg"
                    >
                      <option value="customer">All Customers</option>
                      <option value="owner">All Shop Owners</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">City (optional)</label>
                    <select
                      value={bcCity}
                      onChange={(e) => {
                        setBcCity(e.target.value);
                        setBcVillage('');
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg"
                    >
                      <option value="">All Cities</option>
                      {CITIES.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Village (optional)</label>
                    <select
                      value={bcVillage}
                      onChange={(e) => setBcVillage(e.target.value)}
                      disabled={!selectedCityObj}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DFE5E1] rounded-lg disabled:opacity-50"
                    >
                      <option value="">All Villages</option>
                      {selectedCityObj?.villages.map((v) => (
                        <option key={v.name} value={v.name}>{v.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52605A] mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={bcTitle}
                    onChange={(e) => setBcTitle(e.target.value)}
                    placeholder="e.g. Weekend Grocery Sale in Swabi"
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52605A] mb-1">Message</label>
                  <textarea
                    rows={3}
                    required
                    value={bcMessage}
                    onChange={(e) => setBcMessage(e.target.value)}
                    placeholder="Write the offer or announcement text..."
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Send Notification
                </button>
              </form>

              <div className="bg-white border border-[#DFE5E1] rounded-xl divide-y divide-[#EEF2EF]">
                {state.notifications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#52605A]">No notifications logged.</div>
                ) : (
                  state.notifications.slice(0, 40).map((n) => (
                    <div key={n.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-[#52605A]">
                          <span className="capitalize font-medium text-[#065F46]">{n.recipientRole}</span>
                          <span className="mx-1.5">·</span>
                          <span>{n.type}</span>
                          <span className="mx-1.5">·</span>
                          <span>{formatTimeAgo(n.createdAt)}</span>
                          {n.village && (
                            <>
                              <span className="mx-1.5">·</span>
                              <span>{n.village}, {n.city}</span>
                            </>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-[#11181C] mt-0.5">{n.title}</div>
                        <div className="text-xs text-[#52605A] mt-0.5">{n.message}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => adminDeleteNotification(n.id)}
                        className="text-xs font-semibold text-[#B91C1C] hover:underline shrink-0 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* PLATFORM SETTINGS */}
          {tab === 'settings' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#11181C]">Platform Settings</h1>
                <p className="text-sm text-[#52605A] mt-0.5">
                  Update Easypaisa account details, subscription fees, and paid banner ad rates across Tata Marketplace.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updatePlatformSettings({
                    easypaisaNumber: settingsForm.easypaisaNumber.trim(),
                    easypaisaTitle: settingsForm.easypaisaTitle.trim(),
                    monthlySubscriptionPrice: Number(settingsForm.monthlySubscriptionPrice) || 0,
                    adWeeklyPrice: Number(settingsForm.adWeeklyPrice) || 0,
                    adBiweeklyPrice: Number(settingsForm.adBiweeklyPrice) || 0,
                    adMonthlyPrice: Number(settingsForm.adMonthlyPrice) || 0,
                    adminEmail: settingsForm.adminEmail.trim(),
                  });
                }}
                className="bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Easypaisa Number</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.easypaisaNumber}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, easypaisaNumber: e.target.value }))}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Account Title</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.easypaisaTitle}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, easypaisaTitle: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#52605A] mb-1">Primary Admin Email</label>
                  <input
                    type="email"
                    required
                    value={settingsForm.adminEmail}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, adminEmail: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#EEF2EF]">
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Owner Monthly (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsForm.monthlySubscriptionPrice}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, monthlySubscriptionPrice: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFE5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Ad Weekly (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsForm.adWeeklyPrice}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, adWeeklyPrice: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFE5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Ad Biweekly (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsForm.adBiweeklyPrice}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, adBiweeklyPrice: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFE5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52605A] mb-1">Ad Monthly (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsForm.adMonthlyPrice}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, adMonthlyPrice: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFE5E1] rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                  >
                    Save Settings
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Proof Image Lightbox */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-[#11181C]/70 flex items-center justify-center p-4" onClick={() => setPreviewImage(null)}>
          <div className="bg-white rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3.5 border-b border-[#DFE5E1] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#11181C] truncate">{previewImage.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded hover:bg-[#EEF2EF] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-[#F6F8F6] flex items-center justify-center max-h-[75vh] overflow-auto">
              <SafeImage src={previewImage.url} alt={previewImage.title} className="max-w-full max-h-[68vh] rounded-lg object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
