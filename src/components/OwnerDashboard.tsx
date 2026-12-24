import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Tag,
  Package,
  MessageSquare,
  Boxes,
  BookOpen,
  Users,
  Gift,
  Megaphone,
  Store,
  Lock,
  ArrowLeft,
  AlertTriangle,
  Copy,
  Check,
  Upload,
  Plus,
  Trash2,
  Send,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  AdPlanKey,
  InventoryItem,
  KhataEntry,
  MainCategory,
  OwnerTab,
} from '../types/marketplace';
import { useStore } from '../context/StoreContext';
import { CITIES } from '../data/locations';
import { PRESET_GALLERY } from '../data/seedData';
import {
  buildKhataMessage,
  buildWhatsAppHref,
  compressImageFile,
  daysSince,
  daysUntil,
  formatDateShort,
  formatPKR,
  formatTimeAgo,
} from '../lib/helpers';
import { SafeImage, StarRating, EmptyState } from './BrandUI';

interface OwnerDashboardProps {
  onBackToCustomer: () => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  onBackToCustomer,
}) => {
  const {
    state,
    currentUser,
    currentShop,
    isOwnerUnlocked,
    ownerSubscriptionStatus,
    showToast,
    submitSubscriptionRequest,
    addProductListing,
    deleteProductListing,
    updateOrderStatus,
    replyToProductComment,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    addKhataEntry,
    recordKhataPayment,
    deleteKhataEntry,
    addLoyaltyCustomer,
    logLoyaltyVisit,
    deleteLoyaltyCustomer,
    updateShopRewardRule,
    reviewRewardClaim,
    submitBannerAd,
    updateShopProfile,
  } = useStore();

  const [tab, setTab] = useState<OwnerTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Lock screen state
  const [txId, setTxId] = useState('');
  const [proofImg, setProofImg] = useState<string>('');
  const [copiedNum, setCopiedNum] = useState(false);

  // Scoped strictly to the currently logged-in owner account
  const effectiveOwnerId = currentUser?.id || '';
  const shop =
    currentShop ||
    state.shops.find((s) => s.ownerId === effectiveOwnerId) ||
    null;

  const myProducts = state.products.filter(
    (p) => p.ownerId === effectiveOwnerId || (shop && p.shopId === shop.id)
  );
  const myOrders = state.orders.filter(
    (o) => o.ownerId === effectiveOwnerId || (shop && o.shopId === shop.id)
  );
  const myInventory = state.inventory.filter(
    (i) => i.ownerId === effectiveOwnerId || (shop && i.shopId === shop.id)
  );
  const myKhata = state.khata.filter(
    (k) => k.ownerId === effectiveOwnerId || (shop && k.shopId === shop.id)
  );
  const myLoyalty = state.loyalty.filter(
    (l) => l.ownerId === effectiveOwnerId || (shop && l.shopId === shop.id)
  );
  const myClaims = state.rewardClaims.filter(
    (c) => c.ownerId === effectiveOwnerId || (shop && c.shopId === shop.id)
  );
  const myAds = state.bannerAds.filter(
    (a) => !a.isPlatformDefault && (a.ownerId === effectiveOwnerId || (shop && a.shopId === shop.id))
  );

  // Computed smart alerts
  const expiringItems = useMemo(
    () => myInventory.filter((i) => daysUntil(i.expiryDate) <= 30),
    [myInventory]
  );
  const lowStockItems = useMemo(
    () => myInventory.filter((i) => i.quantity <= i.lowStockThreshold),
    [myInventory]
  );
  const overdueKhata = useMemo(
    () => myKhata.filter((k) => k.amountOwed > 0 && daysSince(k.lastPaymentDate) >= 7),
    [myKhata]
  );
  const inactiveCustomers = useMemo(
    () => myLoyalty.filter((l) => daysSince(l.lastVisitDate) >= 7),
    [myLoyalty]
  );
  const pendingOrders = myOrders.filter((o) => o.status === 'pending' || o.status === 'preparing');
  const pendingClaims = myClaims.filter((c) => c.status === 'pending');

  const totalAlerts =
    expiringItems.length +
    lowStockItems.length +
    overdueKhata.length +
    inactiveCustomers.length +
    pendingOrders.length;

  const totalRevenue = myOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((acc, o) => acc + o.totalPrice, 0);
  const totalKhataReceivable = myKhata.reduce((acc, k) => acc + k.amountOwed, 0);

  const navItems: { key: OwnerTab; label: string; Icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { key: 'overview', label: 'Overview', Icon: LayoutDashboard, badge: totalAlerts > 0 ? totalAlerts : undefined },
    { key: 'listings', label: 'Listings & Offers', Icon: Tag },
    { key: 'orders', label: 'Pickup Orders', Icon: Package, badge: pendingOrders.length || undefined },
    { key: 'engagement', label: 'Likes & Reviews', Icon: MessageSquare },
    { key: 'inventory', label: 'Inventory & Expiry', Icon: Boxes, badge: expiringItems.length + lowStockItems.length || undefined },
    { key: 'khata', label: 'Credit Ledger', Icon: BookOpen, badge: overdueKhata.length || undefined },
    { key: 'loyalty', label: 'Loyalty & Alerts', Icon: Users, badge: inactiveCustomers.length || undefined },
    { key: 'rewards', label: 'Rewards & Claims', Icon: Gift, badge: pendingClaims.length || undefined },
    { key: 'ads', label: 'Banner Ads', Icon: Megaphone },
    { key: 'profile', label: 'Shop Profile', Icon: Store },
  ];

  const handleCopyEasypaisa = () => {
    navigator.clipboard?.writeText(state.settings.easypaisaNumber).catch(() => {});
    setCopiedNum(true);
    showToast('Easypaisa number copied!', 'info');
    setTimeout(() => setCopiedNum(false), 2000);
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 700, 0.72);
      setProofImg(dataUrl);
    } catch {
      showToast('Could not process screenshot image.', 'error');
    }
  };

  const handleSubSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSubscriptionRequest(txId, proofImg || undefined);
    setTxId('');
    setProofImg('');
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#FFFFFF] border-r border-[#DFE5E1] flex-col sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#EEF2EF]">
          <div className="font-display text-lg font-extrabold text-[#065F46] tracking-tight">
            Tata Marketplace
          </div>
          <p className="text-xs text-[#52605A] mt-0.5 truncate">{shop?.name || 'Owner Workspace'}</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map(({ key, label, Icon, badge }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E8F3EE] text-[#065F46] font-semibold'
                    : 'text-[#52605A] hover:bg-[#F6F8F6] hover:text-[#11181C]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== undefined && badge > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#EEF2EF] space-y-1.5">
          <button
            type="button"
            onClick={onBackToCustomer}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#52605A] hover:text-[#11181C] hover:bg-[#F6F8F6] rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Customer Marketplace
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#DFE5E1] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#11181C] cursor-pointer"
        >
          <Menu className="w-5 h-5 text-[#065F46]" />
          Owner Dashboard
        </button>
        <button
          type="button"
          onClick={onBackToCustomer}
          className="text-xs font-medium text-[#065F46] hover:underline cursor-pointer"
        >
          Customer View
        </button>
      </div>

      {/* Mobile Slide-in Menu */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
          <div className="relative w-72 max-w-[82vw] bg-white h-full p-4 flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#EEF2EF]">
              <span className="font-display text-lg font-bold text-[#065F46]">Owner Tools</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1 text-[#52605A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1">
              {navItems.map(({ key, label, Icon, badge }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                    tab === key ? 'bg-[#E8F3EE] text-[#065F46]' : 'text-[#52605A]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {label}
                  </span>
                  {badge !== undefined && badge > 0 && (
                    <span className="font-mono text-xs font-semibold text-[#B45309]">{badge}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 relative min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <p className="text-xs text-[#52605A]">
              Owner Dashboard / {navItems.find((n) => n.key === tab)?.label}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#11181C] mt-0.5">
              {navItems.find((n) => n.key === tab)?.label}
            </h1>
          </div>
          {!isOwnerUnlocked && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1.5 rounded-lg">
              <Lock className="w-3.5 h-3.5" />
              {ownerSubscriptionStatus === 'pending' ? 'Approval Pending' : 'Subscription Locked'}
            </span>
          )}
        </div>

        {/* Preview content stays visible behind Lock Overlay when unsubscribed */}
        <div className={!isOwnerUnlocked ? 'opacity-40 pointer-events-none select-none blur-[1.5px]' : ''}>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Active Listings', value: String(myProducts.length) },
                  { label: 'Pickup Sales', value: formatPKR(totalRevenue) },
                  { label: 'Pending Orders', value: String(pendingOrders.length) },
                  { label: 'Credit (Bakaya)', value: formatPKR(totalKhataReceivable) },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-[#DFE5E1] rounded-xl p-4">
                    <div className="text-xs text-[#52605A]">{kpi.label}</div>
                    <div className="font-mono text-xl sm:text-2xl font-semibold text-[#11181C] mt-1 tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
                <h2 className="font-display text-base font-bold text-[#11181C] mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                  Smart Alerts Center ({totalAlerts})
                </h2>

                {totalAlerts === 0 ? (
                  <p className="text-sm text-[#52605A]">Everything is on track — no urgent expiry, stock, or payment alerts.</p>
                ) : (
                  <div className="divide-y divide-[#EEF2EF]">
                    {expiringItems.map((i) => (
                      <div key={`exp_${i.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-semibold text-[#B45309]">Expiry Alert:</span>{' '}
                          {i.name} expires in <span className="font-mono">{daysUntil(i.expiryDate)} days</span> ({i.expiryDate})
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('inventory')}
                          className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer"
                        >
                          Open Inventory →
                        </button>
                      </div>
                    ))}
                    {lowStockItems.map((i) => (
                      <div key={`low_${i.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-semibold text-[#B91C1C]">Low Stock:</span>{' '}
                          {i.name} has only <span className="font-mono">{i.quantity} {i.unit}</span> remaining.
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('inventory')}
                          className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer"
                        >
                          Restock →
                        </button>
                      </div>
                    ))}
                    {overdueKhata.map((k) => (
                      <div key={`kh_${k.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-semibold text-[#B91C1C]">Overdue Credit (7+ days):</span>{' '}
                          {k.customerName} owes <span className="font-mono">{formatPKR(k.amountOwed)}</span> ({daysSince(k.lastPaymentDate)} days unpaid).
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('khata')}
                          className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer"
                        >
                          Send WhatsApp →
                        </button>
                      </div>
                    ))}
                    {inactiveCustomers.map((l) => (
                      <div key={`loy_${l.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-semibold text-[#B45309]">Inactive Regular Customer:</span>{' '}
                          {l.customerName} hasn't visited in <span className="font-mono">{daysSince(l.lastVisitDate)} days</span>.
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('loyalty')}
                          className="text-xs font-semibold text-[#065F46] hover:underline cursor-pointer"
                        >
                          View Loyalty →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'listings' && (
            <OwnerListingsTab
              shopCity={shop?.city || 'Swabi'}
              shopVillage={shop?.village || 'Dagai'}
              defaultCategory={shop?.category || 'grocery'}
              products={myProducts}
              onAdd={addProductListing}
              onDelete={deleteProductListing}
              showToast={showToast}
            />
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {myOrders.length === 0 ? (
                <EmptyState
                  title="No pickup orders yet"
                  description="When customers place pickup orders from Tata Marketplace, they appear here in real time."
                />
              ) : (
                myOrders.map((order) => (
                  <div key={order.id} className="bg-white border border-[#DFE5E1] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#EEF2EF] shrink-0">
                        <SafeImage src={order.productImage} alt={order.productTitle} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-[#52605A]">
                          <span className="font-mono font-semibold text-[#11181C]">{order.id}</span> · {order.customerName} · {formatTimeAgo(order.createdAt)}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#11181C] mt-0.5">
                          {order.quantity}× {order.productTitle}
                        </h3>
                        {order.pickupNote && (
                          <p className="text-xs text-[#52605A] mt-1">Customer note: “{order.pickupNote}”</p>
                        )}
                        <p className="font-mono text-sm font-semibold text-[#065F46] mt-1 tabular-nums">
                          {formatPKR(order.totalPrice)} · Status: <span className="capitalize">{order.status}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'preparing', 15)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-lg cursor-pointer"
                        >
                          Prepare (15 min)
                        </button>
                      )}
                      {(order.status === 'pending' || order.status === 'preparing') && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'ready')}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                        >
                          Mark Ready (Notify)
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'completed')}
                          className="px-3.5 py-2 text-xs font-semibold text-[#11181C] bg-[#EEF2EF] hover:bg-[#DFE5E1] rounded-lg cursor-pointer"
                        >
                          Mark Picked Up
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'engagement' && (
            <OwnerEngagementTab products={myProducts} onReply={replyToProductComment} />
          )}

          {tab === 'inventory' && (
            <OwnerInventoryTab
              items={myInventory}
              onAdd={addInventoryItem}
              onUpdate={updateInventoryItem}
              onDelete={deleteInventoryItem}
            />
          )}

          {tab === 'khata' && (
            <OwnerKhataTab
              entries={myKhata}
              shopName={shop?.name || 'Our Shop'}
              onAdd={addKhataEntry}
              onRecordPayment={recordKhataPayment}
              onDelete={deleteKhataEntry}
              showToast={showToast}
            />
          )}

          {tab === 'loyalty' && (
            <OwnerLoyaltyTab
              customers={myLoyalty}
              onAdd={addLoyaltyCustomer}
              onLogVisit={logLoyaltyVisit}
              onDelete={deleteLoyaltyCustomer}
            />
          )}

          {tab === 'rewards' && (
            <OwnerRewardsTab
              shop={shop}
              claims={myClaims}
              onSaveRule={updateShopRewardRule}
              onReviewClaim={reviewRewardClaim}
            />
          )}

          {tab === 'ads' && (
            <OwnerAdsTab
              ads={myAds}
              settings={state.settings}
              defaultCity={shop?.city || 'Swabi'}
              defaultVillage={shop?.village || 'Dagai'}
              onSubmit={submitBannerAd}
              showToast={showToast}
            />
          )}

          {tab === 'profile' && shop && (
            <OwnerShopProfileTab shop={shop} onSave={updateShopProfile} />
          )}
        </div>

        {/* Subscription Lock Overlay (PKR 999 / month via Easypaisa) */}
        {!isOwnerUnlocked && (
          <div className="fixed lg:absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#F6F8F6]/70 backdrop-blur-[2px]">
            <div className="bg-white border border-[#DFE5E1] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-[#E8F3EE] text-[#065F46] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#11181C]">
                    Unlock Owner Dashboard
                  </h2>
                  <p className="text-xs text-[#52605A]">
                    Premium Monthly Plan ·{' '}
                    <span className="font-mono font-semibold text-[#065F46]">
                      {formatPKR(state.settings.monthlySubscriptionPrice)} / month
                    </span>
                  </p>
                </div>
              </div>

              {currentUser && (
                <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#F6F8F6] border border-[#DFE5E1] text-xs text-[#52605A]">
                  Registered account: <span className="font-semibold text-[#11181C]">{currentUser.contact}</span>
                  <span className="block mt-0.5">
                    Once approved, only this registered email/phone can open your Owner Dashboard.
                  </span>
                </div>
              )}

              {ownerSubscriptionStatus === 'pending' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]">
                    Your payment screenshot &amp; transaction ID have been submitted. Once approved by Admin, all owner tools unlock automatically.
                  </div>
                  <button
                    type="button"
                    onClick={onBackToCustomer}
                    className="w-full py-2.5 text-sm font-medium border border-[#DFE5E1] rounded-lg hover:bg-[#F6F8F6] cursor-pointer"
                  >
                    Back to Marketplace
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubSubmit} className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#F6F8F6] border border-[#DFE5E1] space-y-1.5">
                    <div className="text-xs font-medium text-[#52605A]">
                      Send {formatPKR(state.settings.monthlySubscriptionPrice)} via Easypaisa:
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-lg font-bold text-[#11181C]">
                          {state.settings.easypaisaNumber}
                        </div>
                        <div className="text-xs text-[#52605A]">{state.settings.easypaisaTitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyEasypaisa}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#DFE5E1] rounded-lg hover:bg-[#EEF2EF] cursor-pointer"
                      >
                        {copiedNum ? <Check className="w-3.5 h-3.5 text-[#065F46]" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedNum ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#11181C] mb-1">
                      Easypaisa Transaction ID
                    </label>
                    <input
                      type="text"
                      required
                      value={txId}
                      onChange={(e) => setTxId(e.target.value)}
                      placeholder="e.g., 1234567890"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#11181C] mb-1">
                      Upload Payment Screenshot
                    </label>
                    <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-[#C7D1CB] hover:border-[#065F46] rounded-lg text-xs font-medium text-[#52605A] cursor-pointer bg-[#F6F8F6]/60">
                      <Upload className="w-4 h-4 text-[#065F46]" />
                      {proofImg ? 'Screenshot attached (click to replace)' : 'Choose screenshot image'}
                      <input type="file" accept="image/*" onChange={handleProofUpload} className="hidden" />
                    </label>
                    {proofImg && (
                      <img src={proofImg} alt="Payment proof preview" className="mt-2 h-24 rounded-lg border border-[#DFE5E1] object-cover" />
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                  >
                    Submit Payment Proof for Admin Approval
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

/* ---------------- SUB-TABS ---------------- */

const OwnerListingsTab: React.FC<{
  shopCity: string;
  shopVillage: string;
  defaultCategory: MainCategory;
  products: ReturnType<typeof useStore>['state']['products'];
  onAdd: ReturnType<typeof useStore>['addProductListing'];
  onDelete: (id: string) => void;
  showToast: (m: string, t?: 'success' | 'error' | 'info') => void;
}> = ({ shopCity, shopVillage, defaultCategory, products, onAdd, onDelete, showToast }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [unit, setUnit] = useState('');
  const [category, setCategory] = useState<MainCategory>(defaultCategory);
  const [city, setCity] = useState(shopCity);
  const [village, setVillage] = useState(shopVillage);
  const [isOffer, setIsOffer] = useState(true);
  const [offerLabel, setOfferLabel] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [images, setImages] = useState<string[]>([PRESET_GALLERY[0].url]);

  const cityObj = CITIES.find((c) => c.name === city) || CITIES[0];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    if (files.length === 0) return;
    try {
      const encoded = await Promise.all(files.map((f) => compressImageFile(f, 800, 0.75)));
      setImages(encoded);
    } catch {
      showToast('Could not process selected image.', 'error');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      title,
      description,
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      unit,
      category,
      images,
      city,
      village,
      isOffer,
      offerLabel,
      validUntil: validUntil || undefined,
    });
    setTitle('');
    setDescription('');
    setPrice('');
    setOriginalPrice('');
    setUnit('');
    setOfferLabel('');
    setValidUntil('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-3.5 h-fit">
        <h2 className="font-display text-base font-bold text-[#11181C]">Post New Product / Offer</h2>
        <p className="text-xs text-[#52605A]">Publishing automatically alerts nearby customers.</p>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Item title (e.g., 1 kg Sugar, Special Karahi)"
          className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description, weight, or menu details"
          className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            required
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price (PKR)"
            className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
          />
          <input
            type="number"
            min={1}
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
            placeholder="Old price (opt.)"
            className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MainCategory)}
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white"
          >
            <option value="grocery">Grocery &amp; Kiryana</option>
            <option value="hotel_food">Hotels &amp; Food</option>
            <option value="cafes">Cafes &amp; Snacks</option>
          </select>
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Unit (e.g., 1 kg)"
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <select
            value={city}
            onChange={(e) => {
              const n = CITIES.find((c) => c.name === e.target.value);
              setCity(e.target.value);
              setVillage(n?.villages[0]?.name || '');
            }}
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white"
          >
            {CITIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white"
          >
            {cityObj.villages.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#11181C] cursor-pointer">
          <input
            type="checkbox"
            checked={isOffer}
            onChange={(e) => setIsOffer(e.target.checked)}
            className="rounded border-[#DFE5E1] text-[#065F46]"
          />
          Mark as Special Offer (sends notification to nearby users)
        </label>

        {isOffer && (
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={offerLabel}
              onChange={(e) => setOfferLabel(e.target.value)}
              placeholder="Badge (e.g., Save PKR 50)"
              className="px-3 py-2 text-xs border border-[#DFE5E1] rounded-lg"
            />
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="px-3 py-2 text-xs border border-[#DFE5E1] rounded-lg"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#11181C] mb-1.5">Photos (up to 3)</label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {PRESET_GALLERY.slice(0, 5).map((g) => (
              <button
                key={g.url}
                type="button"
                onClick={() => setImages([g.url])}
                className={`w-11 h-9 rounded overflow-hidden border-2 cursor-pointer ${
                  images[0] === g.url ? 'border-[#065F46]' : 'border-transparent opacity-70'
                }`}
                title={g.label}
              >
                <img src={g.url} alt={g.label} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
          <label className="flex items-center justify-center gap-2 py-2.5 px-3 border border-dashed border-[#C7D1CB] hover:border-[#065F46] rounded-lg text-xs text-[#52605A] cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#065F46]" />
            Upload 1–3 photos from device
            <input type="file" accept="image/*" multiple onChange={handleUpload} className="hidden" />
          </label>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
        >
          Publish Live &amp; Notify Nearby Users
        </button>
      </form>

      <div className="lg:col-span-3 space-y-3">
        <h2 className="font-display text-base font-bold text-[#11181C]">
          Your Active Posts ({products.length})
        </h2>
        {products.map((p) => (
          <div key={p.id} className="bg-white border border-[#DFE5E1] rounded-xl p-4 flex items-center gap-4">
            <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EEF2EF] shrink-0">
              <SafeImage src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm text-[#11181C] truncate">{p.title}</h3>
              <p className="text-xs text-[#52605A] mt-0.5">
                {p.village}, {p.city} · {p.likes.length} likes · {p.comments.length} reviews
              </p>
              <p className="font-mono text-sm font-semibold text-[#065F46] mt-1 tabular-nums">
                {formatPKR(p.price)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(p.id)}
              className="p-2 text-[#52605A] hover:text-[#B91C1C] cursor-pointer"
              aria-label={`Delete ${p.title}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const OwnerEngagementTab: React.FC<{
  products: ReturnType<typeof useStore>['state']['products'];
  onReply: (productId: string, commentId: string, reply: string) => void;
}> = ({ products, onReply }) => {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      {products.map((p) => (
        <div key={p.id} className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF2EF]">
            <h3 className="font-display text-base font-bold text-[#11181C]">{p.title}</h3>
            <span className="text-xs font-medium text-[#52605A] tabular-nums">
              {p.likes.length} likes · {p.comments.length} comments
            </span>
          </div>
          {p.comments.length === 0 ? (
            <p className="text-xs text-[#52605A] mt-3">No customer comments yet.</p>
          ) : (
            <div className="space-y-3 mt-3">
              {p.comments.map((c) => (
                <div key={c.id} className="p-3 bg-[#F6F8F6] rounded-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#11181C]">{c.userName}</span>
                    <StarRating rating={c.rating} />
                  </div>
                  <p className="text-xs text-[#52605A] mt-1">{c.text}</p>
                  {c.ownerReply ? (
                    <p className="text-xs text-[#065F46] mt-2 font-medium">Your reply: {c.ownerReply}</p>
                  ) : (
                    <div className="flex gap-2 mt-2">
                      <input
                        type="text"
                        value={replyDrafts[c.id] || ''}
                        onChange={(e) => setReplyDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                        placeholder="Write a shop reply…"
                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#DFE5E1] rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onReply(p.id, c.id, replyDrafts[c.id] || '');
                          setReplyDrafts((d) => ({ ...d, [c.id]: '' }));
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] rounded-md cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const OwnerInventoryTab: React.FC<{
  items: InventoryItem[];
  onAdd: ReturnType<typeof useStore>['addInventoryItem'];
  onUpdate: ReturnType<typeof useStore>['updateInventoryItem'];
  onDelete: (id: string) => void;
}> = ({ items, onAdd, onUpdate, onDelete }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Staples');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('packs');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [expiryDate, setExpiryDate] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      name,
      category,
      price: Number(price),
      quantity: Number(quantity),
      unit,
      lowStockThreshold: Number(lowStockThreshold),
      expiryDate,
    });
    setName('');
    setPrice('');
    setQuantity('');
    setExpiryDate('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#DFE5E1] rounded-xl p-5">
        <h2 className="font-display text-base font-bold text-[#11181C] mb-3">
          Add Stock Item &amp; Expiry Date
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Item (e.g., Chips, Sugar Bag)"
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
          />
          <input
            type="number"
            required
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price (PKR)"
            className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
          />
          <div className="flex gap-2">
            <input
              type="number"
              required
              min={0}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Qty"
              className="w-1/2 px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
            />
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Unit"
              className="w-1/2 px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
            />
          </div>
          <input
            type="date"
            required
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
          <div className="flex items-center gap-2 text-xs text-[#52605A]">
            <label>Category:</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-28 px-2 py-1 border border-[#DFE5E1] rounded"
            />
            <label>Alert when below:</label>
            <input
              type="number"
              min={1}
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              className="w-16 px-2 py-1 font-mono border border-[#DFE5E1] rounded"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Save Stock Item
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[680px]">
          <thead className="bg-[#F6F8F6] text-xs text-[#52605A] border-b border-[#DFE5E1]">
            <tr>
              <th className="py-3 px-4 font-medium">Product</th>
              <th className="py-3 px-4 font-medium text-right">Price</th>
              <th className="py-3 px-4 font-medium text-center">Stock</th>
              <th className="py-3 px-4 font-medium">Expiry Date</th>
              <th className="py-3 px-4 font-medium">Alerts</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2EF]">
            {items.map((item) => {
              const expDays = daysUntil(item.expiryDate);
              const isExpiring = expDays <= 30;
              const isLow = item.quantity <= item.lowStockThreshold;
              return (
                <tr key={item.id} className="hover:bg-[#F6F8F6]/60">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#11181C]">{item.name}</div>
                    <div className="text-xs text-[#52605A]">{item.category}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{formatPKR(item.price)}</td>
                  <td className="py-3 px-4 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdate(item.id, { quantity: Math.max(0, item.quantity - 1) })}
                        className="w-6 h-6 rounded border border-[#DFE5E1] hover:bg-[#EEF2EF] text-xs font-bold cursor-pointer"
                        title="Record 1 sold"
                      >
                        −
                      </button>
                      <span className="font-mono text-xs tabular-nums w-16 text-center">
                        {item.quantity} {item.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdate(item.id, { quantity: item.quantity + 1 })}
                        className="w-6 h-6 rounded border border-[#DFE5E1] hover:bg-[#EEF2EF] text-xs font-bold cursor-pointer"
                        title="Add 1 stock"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums">{item.expiryDate}</td>
                  <td className="py-3 px-4 text-xs space-y-1">
                    {isExpiring && (
                      <div className="font-semibold text-[#B45309]">
                        {expDays <= 0 ? 'Expired' : `Expires in ${expDays}d`}
                      </div>
                    )}
                    {isLow && <div className="font-semibold text-[#B91C1C]">Low stock</div>}
                    {!isExpiring && !isLow && <span className="text-[#065F46]">Healthy</span>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="text-[#52605A] hover:text-[#B91C1C] cursor-pointer"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const OwnerKhataTab: React.FC<{
  entries: KhataEntry[];
  shopName: string;
  onAdd: ReturnType<typeof useStore>['addKhataEntry'];
  onRecordPayment: (id: string, amount: number, note?: string) => void;
  onDelete: (id: string) => void;
  showToast: (m: string, t?: 'success' | 'error' | 'info') => void;
}> = ({ entries, shopName, onAdd, onRecordPayment, onDelete, showToast }) => {
  const [customerName, setCustomerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [amountOwed, setAmountOwed] = useState('');
  const [note, setNote] = useState('');
  const [payDraft, setPayDraft] = useState<Record<string, string>>({});

  // Multilingual WhatsApp reminder modal
  const [reminderEntry, setReminderEntry] = useState<KhataEntry | null>(null);
  const [msgLang, setMsgLang] = useState<'en' | 'ur' | 'ps'>('en');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({ customerName, whatsapp, amountOwed: Number(amountOwed), note });
    setCustomerName('');
    setWhatsapp('');
    setAmountOwed('');
    setNote('');
  };

  const reminderMessage = reminderEntry
    ? buildKhataMessage(msgLang, reminderEntry.customerName, reminderEntry.amountOwed, shopName)
    : '';

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#DFE5E1] rounded-xl p-5">
        <h2 className="font-display text-base font-bold text-[#11181C] mb-3">
          Add Customer Credit (Khata / Bakaya)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer Name"
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
          />
          <input
            type="text"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="WhatsApp (03001234567)"
            className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
          />
          <input
            type="number"
            required
            min={1}
            value={amountOwed}
            onChange={(e) => setAmountOwed(e.target.value)}
            placeholder="Balance (PKR)"
            className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Items / note"
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
          />
        </div>
        <button
          type="submit"
          className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
        >
          Add to Credit Ledger
        </button>
      </form>

      <div className="space-y-3">
        {entries.map((entry) => {
          const unpaidDays = daysSince(entry.lastPaymentDate);
          const overdue = entry.amountOwed > 0 && unpaidDays >= 7;
          return (
            <div key={entry.id} className="bg-white border border-[#DFE5E1] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-[#11181C]">
                    {entry.customerName}
                  </span>
                  <span className="font-mono text-xs text-[#52605A]">{entry.whatsapp}</span>
                  {overdue && (
                    <span className="text-xs font-semibold text-[#B91C1C]">
                      · Overdue {unpaidDays} days
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#52605A]">{entry.note || 'Credit purchase'}</p>
                <p className="font-mono text-base font-semibold text-[#11181C] tabular-nums">
                  Remaining: {formatPKR(entry.amountOwed)}{' '}
                  <span className="text-xs font-normal text-[#52605A]">
                    (of {formatPKR(entry.originalAmount)})
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {entry.amountOwed > 0 && (
                  <>
                    <input
                      type="number"
                      min={1}
                      value={payDraft[entry.id] || ''}
                      onChange={(e) => setPayDraft((d) => ({ ...d, [entry.id]: e.target.value }))}
                      placeholder="Paid PKR"
                      className="w-24 px-2.5 py-2 text-xs font-mono border border-[#DFE5E1] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const amt = Number(payDraft[entry.id]);
                        if (amt > 0) {
                          onRecordPayment(entry.id, amt);
                          setPayDraft((d) => ({ ...d, [entry.id]: '' }));
                        }
                      }}
                      className="px-3 py-2 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                    >
                      Deduct Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReminderEntry(entry);
                        setMsgLang('en');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#11181C] bg-[#EEF2EF] hover:bg-[#DFE5E1] rounded-lg cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-[#065F46]" />
                      WhatsApp Reminder
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(entry.id)}
                  className="p-2 text-[#52605A] hover:text-[#B91C1C] cursor-pointer"
                  aria-label={`Delete ${entry.customerName}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Multilingual WhatsApp Reminder Modal (English / Urdu / Pashto) */}
      {reminderEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/45" onClick={() => setReminderEntry(null)} />
          <div className="relative bg-white border border-[#DFE5E1] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#11181C]">Send WhatsApp Reminder</h3>
              <button
                type="button"
                onClick={() => setReminderEntry(null)}
                className="p-1 text-[#52605A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#52605A]">
              To: <strong className="text-[#11181C]">{reminderEntry.customerName}</strong> ({reminderEntry.whatsapp})
            </p>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[#EEF2EF] rounded-lg">
              {[
                { key: 'en' as const, label: 'English' },
                { key: 'ur' as const, label: 'Urdu' },
                { key: 'ps' as const, label: 'Pashto' },
              ].map((l) => (
                <button
                  key={l.key}
                  type="button"
                  onClick={() => setMsgLang(l.key)}
                  className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    msgLang === l.key ? 'bg-white text-[#065F46] shadow-sm' : 'text-[#52605A]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div
              dir={msgLang === 'en' ? 'ltr' : 'rtl'}
              className="p-4 rounded-xl bg-[#F6F8F6] border border-[#DFE5E1] text-sm text-[#11181C] leading-relaxed"
            >
              {reminderMessage}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(reminderMessage).catch(() => {});
                  showToast('Reminder copied to clipboard!', 'success');
                }}
                className="flex-1 py-2.5 text-xs font-semibold border border-[#DFE5E1] rounded-lg hover:bg-[#F6F8F6] cursor-pointer"
              >
                Copy Message
              </button>
              <a
                href={buildWhatsAppHref(reminderEntry.whatsapp, reminderMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg inline-flex items-center justify-center gap-1.5"
              >
                Open WhatsApp
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const OwnerLoyaltyTab: React.FC<{
  customers: ReturnType<typeof useStore>['state']['loyalty'];
  onAdd: ReturnType<typeof useStore>['addLoyaltyCustomer'];
  onLogVisit: (id: string, amount: number) => void;
  onDelete: (id: string) => void;
}> = ({ customers, onAdd, onLogVisit, onDelete }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [spent, setSpent] = useState('');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      customerName: name,
      phone,
      totalOrders: 1,
      totalSpent: Number(spent || 0),
      lastVisitDate: new Date().toISOString(),
      notes,
    });
    setName('');
    setPhone('');
    setSpent('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#DFE5E1] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Regular customer name"
          className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <input
          type="text"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone number"
          className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
        />
        <input
          type="number"
          min={0}
          value={spent}
          onChange={(e) => setSpent(e.target.value)}
          placeholder="Total spent PKR"
          className="px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
        />
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Buying pattern note"
          className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
        >
          Track Customer
        </button>
      </form>

      <div className="space-y-3">
        {customers.map((c) => {
          const idle = daysSince(c.lastVisitDate);
          const inactive = idle >= 7;
          const frequent = c.totalOrders >= 8;
          return (
            <div key={c.id} className="bg-white border border-[#DFE5E1] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-[#11181C]">{c.customerName}</span>
                  <span className="font-mono text-xs text-[#52605A]">{c.phone}</span>
                  {frequent && <span className="text-xs font-semibold text-[#065F46]">· Frequent Buyer</span>}
                  {inactive && (
                    <span className="text-xs font-semibold text-[#B45309]">· Not visited in {idle} days</span>
                  )}
                </div>
                <p className="text-xs text-[#52605A] mt-1">
                  {c.totalOrders} orders · <span className="font-mono">{formatPKR(c.totalSpent)}</span> lifetime · Last visit {formatDateShort(c.lastVisitDate)}
                </p>
                {c.notes && <p className="text-xs text-[#52605A] mt-0.5 italic">{c.notes}</p>}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLogVisit(c.id, 1000)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                >
                  Log Visit Today
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c.id)}
                  className="p-2 text-[#52605A] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const OwnerRewardsTab: React.FC<{
  shop: ReturnType<typeof useStore>['currentShop'];
  claims: ReturnType<typeof useStore>['state']['rewardClaims'];
  onSaveRule: ReturnType<typeof useStore>['updateShopRewardRule'];
  onReviewClaim: (id: string, d: 'approved' | 'rejected') => void;
}> = ({ shop, claims, onSaveRule, onReviewClaim }) => {
  const [enabled, setEnabled] = useState(shop?.rewardRule?.enabled ?? true);
  const [threshold, setThreshold] = useState(String(shop?.rewardRule?.spendThreshold || 5000));
  const [rewardAmt, setRewardAmt] = useState(String(shop?.rewardRule?.rewardAmount || 200));
  const [desc, setDesc] = useState(
    shop?.rewardRule?.description || 'Spend PKR 5,000 and earn PKR 200 cashback in your wallet.'
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveRule({
      enabled,
      spendThreshold: Number(threshold),
      rewardAmount: Number(rewardAmt),
      description: desc,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleSave} className="bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-4 h-fit">
        <h2 className="font-display text-base font-bold text-[#11181C]">Shop Cashback Promotion</h2>
        <label className="flex items-center gap-2 text-sm font-medium text-[#11181C] cursor-pointer">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Enable reward promotion for customers
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#52605A] mb-1">Spend Threshold (PKR)</label>
            <input
              type="number"
              required
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs text-[#52605A] mb-1">Free Cashback (PKR)</label>
            <input
              type="number"
              required
              value={rewardAmt}
              onChange={(e) => setRewardAmt(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
            />
          </div>
        </div>
        <textarea
          rows={2}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <button
          type="submit"
          className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
        >
          Save Promotion Rule
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#11181C]">Customer Cashback Claims</h2>
        {claims.length === 0 ? (
          <p className="text-xs text-[#52605A]">No reward claims submitted yet.</p>
        ) : (
          claims.map((c) => (
            <div key={c.id} className="bg-white border border-[#DFE5E1] rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#11181C]">{c.customerName}</span>
                <span className="font-mono text-sm font-semibold text-[#065F46]">
                  +{formatPKR(c.requestedReward)}
                </span>
              </div>
              <p className="text-xs text-[#52605A]">
                Claimed purchase: {formatPKR(c.purchaseAmount)} · {c.receiptNote || 'Counter purchase'}
              </p>
              {c.status === 'pending' ? (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onReviewClaim(c.id, 'approved')}
                    className="flex-1 py-1.5 text-xs font-semibold text-white bg-[#065F46] rounded-lg cursor-pointer"
                  >
                    Approve &amp; Credit Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => onReviewClaim(c.id, 'rejected')}
                    className="flex-1 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#FECACA] rounded-lg cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              ) : (
                <p className="text-xs font-medium capitalize text-[#52605A]">Status: {c.status}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const OwnerAdsTab: React.FC<{
  ads: ReturnType<typeof useStore>['state']['bannerAds'];
  settings: ReturnType<typeof useStore>['state']['settings'];
  defaultCity: string;
  defaultVillage: string;
  onSubmit: ReturnType<typeof useStore>['submitBannerAd'];
  showToast: (m: string, t?: 'success' | 'error' | 'info') => void;
}> = ({ ads, settings, defaultCity, defaultVillage, onSubmit, showToast }) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [plan, setPlan] = useState<AdPlanKey>('weekly');
  const [city, setCity] = useState(defaultCity);
  const [village, setVillage] = useState(defaultVillage);
  const [imageUrl, setImageUrl] = useState(PRESET_GALLERY[5].url);
  const [transactionId, setTransactionId] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');

  const cityObj = CITIES.find((c) => c.name === city) || CITIES[0];

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setImageUrl(await compressImageFile(f, 960, 0.78));
    } catch {
      showToast('Invalid banner image.', 'error');
    }
  };

  const handleProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setScreenshotUrl(await compressImageFile(f, 700, 0.72));
    } catch {
      showToast('Invalid screenshot image.', 'error');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      subtitle,
      imageUrl,
      city,
      village,
      plan,
      transactionId,
      screenshotUrl: screenshotUrl || undefined,
    });
    setTitle('');
    setSubtitle('');
    setTransactionId('');
    setScreenshotUrl('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-[#11181C]">Launch Paid Home Banner Ad</h2>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'weekly' as AdPlanKey, label: '1 Week', price: settings.adWeeklyPrice },
            { key: 'biweekly' as AdPlanKey, label: '2 Weeks', price: settings.adBiweeklyPrice },
            { key: 'monthly' as AdPlanKey, label: '1 Month', price: settings.adMonthlyPrice },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPlan(opt.key)}
              className={`p-3 rounded-xl border text-center cursor-pointer ${
                plan === opt.key
                  ? 'border-[#065F46] bg-[#E8F3EE] text-[#065F46]'
                  : 'border-[#DFE5E1] bg-white text-[#11181C]'
              }`}
            >
              <div className="text-xs font-semibold">{opt.label}</div>
              <div className="font-mono text-sm font-bold mt-0.5 tabular-nums">{formatPKR(opt.price)}</div>
            </button>
          ))}
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Banner headline (e.g., Weekend Sugar Sale)"
          className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <input
          type="text"
          required
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Short offer subtitle"
          className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <select
            value={city}
            onChange={(e) => {
              const n = CITIES.find((c) => c.name === e.target.value);
              setCity(e.target.value);
              setVillage(n?.villages[0]?.name || '');
            }}
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white"
          >
            {CITIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white"
          >
            {cityObj.villages.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center justify-center gap-2 py-2.5 border border-dashed border-[#C7D1CB] rounded-lg text-xs text-[#52605A] cursor-pointer">
          <Upload className="w-4 h-4 text-[#065F46]" />
          Upload Banner Photo
          <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
        </label>

        <div className="p-3 rounded-lg bg-[#F6F8F6] text-xs text-[#52605A]">
          Send payment to Easypaisa: <span className="font-mono font-semibold text-[#11181C]">{settings.easypaisaNumber}</span>
        </div>

        <input
          type="text"
          required
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
          placeholder="Easypaisa Transaction ID"
          className="w-full px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg"
        />

        <label className="flex items-center justify-center gap-2 py-2 border border-dashed border-[#C7D1CB] rounded-lg text-xs text-[#52605A] cursor-pointer">
          <Upload className="w-3.5 h-3.5 text-[#065F46]" />
          {screenshotUrl ? 'Payment screenshot attached' : 'Upload payment screenshot (optional)'}
          <input type="file" accept="image/*" onChange={handleProof} className="hidden" />
        </label>

        <button
          type="submit"
          className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
        >
          Submit Banner Ad for Admin Approval
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#11181C]">Submitted Ads ({ads.length})</h2>
        {ads.length === 0 ? (
          <p className="text-xs text-[#52605A]">No banner ads submitted yet.</p>
        ) : (
          ads.map((ad) => (
            <div key={ad.id} className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
              <SafeImage src={ad.imageUrl} alt={ad.title} className="w-full h-32 object-cover" />
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm text-[#11181C]">{ad.title}</h3>
                  <p className="text-xs text-[#52605A]">
                    {ad.plan} · {formatPKR(ad.price)} · Tx: <span className="font-mono">{ad.transactionId}</span>
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold capitalize ${
                    ad.status === 'approved'
                      ? 'text-[#065F46]'
                      : ad.status === 'rejected'
                        ? 'text-[#B91C1C]'
                        : 'text-[#B45309]'
                  }`}
                >
                  {ad.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const OwnerShopProfileTab: React.FC<{
  shop: NonNullable<ReturnType<typeof useStore>['currentShop']>;
  onSave: ReturnType<typeof useStore>['updateShopProfile'];
}> = ({ shop, onSave }) => {
  const [name, setName] = useState(shop.name);
  const [category, setCategory] = useState<MainCategory>(shop.category);
  const [city, setCity] = useState(shop.city);
  const [village, setVillage] = useState(shop.village);
  const [address, setAddress] = useState(shop.address);
  const [phone, setPhone] = useState(shop.phone);
  const [hours, setHours] = useState(shop.openingHours);
  const [description, setDescription] = useState(shop.description);

  const cityObj = CITIES.find((c) => c.name === city) || CITIES[0];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, category, city, village, address, phone, openingHours: hours, description });
  };

  return (
    <form onSubmit={handleSave} className="bg-white border border-[#DFE5E1] rounded-xl p-6 max-w-2xl space-y-4">
      <h2 className="font-display text-lg font-bold text-[#11181C]">Business Profile</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs text-[#52605A] mb-1">Shop / Hotel / Cafe Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg" />
        </div>
        <div>
          <label className="block text-xs text-[#52605A] mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as MainCategory)} className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white">
            <option value="grocery">Grocery &amp; Kiryana</option>
            <option value="hotel_food">Hotels &amp; Food</option>
            <option value="cafes">Cafes &amp; Snacks</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#52605A] mb-1">City</label>
          <select
            value={city}
            onChange={(e) => {
              const n = CITIES.find((c) => c.name === e.target.value);
              setCity(e.target.value);
              setVillage(n?.villages[0]?.name || '');
            }}
            className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white"
          >
            {CITIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#52605A] mb-1">Village / Area</label>
          <select value={village} onChange={(e) => setVillage(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white">
            {cityObj.villages.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#52605A] mb-1">Phone / WhatsApp</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-[#DFE5E1] rounded-lg" />
        </div>
        <div>
          <label className="block text-xs text-[#52605A] mb-1">Opening Hours</label>
          <input value={hours} onChange={(e) => setHours(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg" />
        </div>
      </div>
      <div>
        <label className="block text-xs text-[#52605A] mb-1">Street Address</label>
        <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg" />
      </div>
      <div>
        <label className="block text-xs text-[#52605A] mb-1">Description</label>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg" />
      </div>
      <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer">
        Save Shop Profile
      </button>
    </form>
  );
};
