import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Clock,
  Phone,
  Gift,
  Wallet,
  ArrowRight,
  LogOut,
  Store,
  CheckCircle2,
  Package,
  Lock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CITIES, distanceKm, findVillageCoords, formatDistance } from '../data/locations';
import { categoryLabel, formatDateShort, formatPKR, formatTimeAgo } from '../lib/helpers';
import { SafeImage, StarRating, EmptyState } from './BrandUI';

export const NearbyShopsView: React.FC<{ onViewShopProduct: (productId: string) => void }> = ({
  onViewShopProduct,
}) => {
  const { state, selectedCity, selectedVillage } = useStore();
  const userCoords = findVillageCoords(selectedCity, selectedVillage);

  const shopsWithDistance = useMemo(
    () =>
      state.shops
        .map((shop) => ({
          ...shop,
          km: distanceKm(userCoords.lat, userCoords.lng, shop.lat, shop.lng),
          offers: state.products.filter((p) => p.shopId === shop.id),
        }))
        .sort((a, b) => a.km - b.km),
    [state.shops, state.products, userCoords]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#11181C]">Nearby Shops &amp; Hotels</h1>
        <p className="text-sm text-[#52605A] mt-1">
          Sorted by distance from {selectedVillage}, {selectedCity} · tap any active offer to order for pickup
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {shopsWithDistance.map((shop) => (
          <div key={shop.id} className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-[#EEF2EF] relative">
              <SafeImage
                src={shop.coverImage}
                alt={shop.name}
                fallbackLabel={shop.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="text-xs text-[#52605A]">
                {categoryLabel(shop.category)} · <span className="tabular-nums">{formatDistance(shop.km)}</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#11181C] mt-1">{shop.name}</h2>
              <p className="text-xs text-[#52605A] mt-1.5 leading-relaxed line-clamp-2">
                {shop.description}
              </p>

              <div className="mt-3 flex items-center gap-2 text-xs text-[#52605A]">
                <StarRating rating={shop.rating} />
                <span className="tabular-nums">{shop.rating.toFixed(1)} ({shop.reviewCount})</span>
              </div>

              <div className="mt-3 pt-3 border-t border-[#EEF2EF] space-y-1 text-xs text-[#52605A]">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-[#065F46]" />
                  <span className="truncate">{shop.address}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{shop.openingHours}</span>
                </div>
                {shop.phone && (
                  <div className="flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{shop.phone}</span>
                  </div>
                )}
              </div>

              {shop.rewardRule?.enabled && (
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#E8F3EE] text-[11px] font-medium text-[#065F46]">
                  Cashback: Spend {formatPKR(shop.rewardRule.spendThreshold)}, earn {formatPKR(shop.rewardRule.rewardAmount)}
                </div>
              )}

              {shop.offers.length > 0 && (
                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => onViewShopProduct(shop.offers[0].id)}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    View {shop.offers.length} {shop.offers.length === 1 ? 'Listing' : 'Listings'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MyOrdersView: React.FC<{ onBrowse: () => void }> = ({ onBrowse }) => {
  const { state, currentUser } = useStore();
  const orders = currentUser
    ? state.orders.filter((o) => o.customerId === currentUser.id)
    : [];

  const statusMeta = (status: string) => {
    switch (status) {
      case 'ready':
        return { label: 'Ready for Pickup', cls: 'text-[#065F46] bg-[#E8F3EE]' };
      case 'preparing':
        return { label: 'Preparing (10–15 min)', cls: 'text-[#B45309] bg-[#FFFBEB]' };
      case 'completed':
        return { label: 'Completed', cls: 'text-[#52605A] bg-[#EEF2EF]' };
      case 'cancelled':
        return { label: 'Cancelled', cls: 'text-[#B91C1C] bg-[#FEF2F2]' };
      default:
        return { label: 'Waiting for Shop', cls: 'text-[#11181C] bg-[#EEF2EF]' };
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#11181C]">My Pickup Orders</h1>
        <p className="text-sm text-[#52605A] mt-1">
          Orders are prepared at the shop in 10–15 minutes. You will be notified when ready for pickup.
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="No pickup orders yet"
          description="Browse nearby grocery stores, hotels, and cafes to place your first pickup order."
          actionLabel="Explore Marketplace"
          onAction={onBrowse}
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const meta = statusMeta(order.status);
            return (
              <div
                key={order.id}
                className="bg-white border border-[#DFE5E1] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EEF2EF] shrink-0">
                  <SafeImage
                    src={order.productImage}
                    alt={order.productTitle}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#52605A]">
                    <span className="font-mono font-medium text-[#11181C]">{order.id}</span>
                    <span>·</span>
                    <span>{order.shopName}</span>
                    <span>·</span>
                    <span>{formatTimeAgo(order.createdAt)}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#11181C] mt-0.5 truncate">
                    {order.quantity}× {order.productTitle}
                  </h3>
                  {order.status === 'ready' && (
                    <p className="text-xs font-medium text-[#065F46] mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Your order is ready! Visit {order.shopName} to collect it.
                    </p>
                  )}
                  {order.status === 'preparing' && (
                    <p className="text-xs text-[#B45309] mt-1 flex items-center gap-1">
                      <Package className="w-3.5 h-3.5" />
                      Ready in approx. {order.readyEtaMinutes || 15} minutes.
                    </p>
                  )}
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded ${meta.cls}`}>
                    {meta.label}
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#11181C] tabular-nums">
                    {formatPKR(order.totalPrice)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const RewardsWalletView: React.FC<{ onRequireAuth: () => void }> = ({ onRequireAuth }) => {
  const { state, currentUser, submitRewardClaim, submitWithdrawalRequest } = useStore();
  const [subTab, setSubTab] = useState<'rewards' | 'withdraw'>('rewards');

  // Claim state
  const [claimShopId, setClaimShopId] = useState(
    state.shops.find((s) => s.rewardRule?.enabled)?.id || ''
  );
  const [purchaseAmount, setPurchaseAmount] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [claimError, setClaimError] = useState('');

  // Withdraw state
  const [method, setMethod] = useState<'Easypaisa' | 'JazzCash' | 'Bank Transfer'>('Easypaisa');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawError, setWithdrawError] = useState('');

  const promoShops = state.shops.filter((s) => s.rewardRule?.enabled);
  const myClaims = currentUser ? state.rewardClaims.filter((c) => c.customerId === currentUser.id) : [];
  const myWithdrawals = currentUser
    ? state.withdrawals.filter((w) => w.customerId === currentUser.id)
    : [];

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const res = submitRewardClaim(claimShopId, Number(purchaseAmount), receiptNote);
    if (!res.ok) {
      setClaimError(res.error || 'Could not submit claim.');
      return;
    }
    setPurchaseAmount('');
    setReceiptNote('');
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const res = submitWithdrawalRequest({
      method,
      accountNumber,
      accountTitle,
      amount: Number(withdrawAmount),
    });
    if (!res.ok) {
      setWithdrawError(res.error || 'Could not submit withdrawal.');
      return;
    }
    setWithdrawAmount('');
    setAccountNumber('');
    setAccountTitle('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12 space-y-6">
      {/* Wallet Hero */}
      <div className="bg-[#065F46] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-white/80">Available Rewards Wallet</p>
          <p className="font-mono text-3xl sm:text-4xl font-semibold mt-1 tabular-nums">
            {formatPKR(currentUser?.walletBalance || 0)}
          </p>
          <p className="text-xs text-white/80 mt-2 max-w-md">
            Buy from participating shops, claim cashback here, and withdraw directly to Easypaisa, JazzCash, or Bank.
          </p>
        </div>
        <div className="flex items-center gap-2 p-1 bg-white/15 rounded-lg self-start sm:self-center">
          <button
            type="button"
            onClick={() => setSubTab('rewards')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              subTab === 'rewards' ? 'bg-white text-[#065F46]' : 'text-white hover:bg-white/10'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            Rewards
          </button>
          <button
            type="button"
            onClick={() => setSubTab('withdraw')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              subTab === 'withdraw' ? 'bg-white text-[#065F46]' : 'text-white hover:bg-white/10'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Withdraw
          </button>
        </div>
      </div>

      {subTab === 'rewards' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#11181C]">Active Shop Promotions</h2>
            {promoShops.map((shop) => (
              <div key={shop.id} className="bg-white border border-[#DFE5E1] rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#11181C] text-sm">{shop.name}</h3>
                    <p className="text-xs text-[#52605A] mt-0.5">
                      {shop.village}, {shop.city}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#065F46] tabular-nums shrink-0">
                    +{formatPKR(shop.rewardRule!.rewardAmount)}
                  </span>
                </div>
                <p className="text-xs text-[#52605A] mt-2 leading-relaxed">
                  {shop.rewardRule!.description}
                </p>
                <button
                  type="button"
                  onClick={() => setClaimShopId(shop.id)}
                  className="mt-3 text-xs font-semibold text-[#065F46] hover:underline cursor-pointer"
                >
                  Select to claim reward →
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <form onSubmit={handleClaim} className="bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#11181C]">
                Claim Cashback ("I Bought This Amount")
              </h2>
              {claimError && (
                <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg">{claimError}</p>
              )}
              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Participating Shop</label>
                <select
                  value={claimShopId}
                  onChange={(e) => setClaimShopId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg bg-white"
                >
                  {promoShops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Spend {formatPKR(s.rewardRule!.spendThreshold)} → Get {formatPKR(s.rewardRule!.rewardAmount)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Amount Purchased (PKR)</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={purchaseAmount}
                  onChange={(e) => setPurchaseAmount(e.target.value)}
                  placeholder="e.g., 5200"
                  className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Receipt / Counter Note</label>
                <input
                  type="text"
                  value={receiptNote}
                  onChange={(e) => setReceiptNote(e.target.value)}
                  placeholder="e.g., Bought today at counter"
                  className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
              >
                Send Claim to Shop Owner
              </button>
            </form>

            {myClaims.length > 0 && (
              <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
                <h3 className="text-sm font-bold text-[#11181C] mb-3">My Reward Claims</h3>
                <div className="divide-y divide-[#EEF2EF]">
                  {myClaims.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                      <div>
                        <div className="font-semibold text-[#11181C]">{c.shopName}</div>
                        <div className="text-[#52605A]">
                          Spent {formatPKR(c.purchaseAmount)} · {formatDateShort(c.createdAt)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-semibold text-[#065F46]">+{formatPKR(c.requestedReward)}</div>
                        <div className="capitalize text-[#52605A]">{c.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleWithdraw} className="bg-white border border-[#DFE5E1] rounded-xl p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#11181C]">Request Withdrawal</h2>
            {withdrawError && (
              <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg">{withdrawError}</p>
            )}
            <div>
              <label className="block text-xs font-medium text-[#11181C] mb-1">Payout Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'Easypaisa' | 'JazzCash' | 'Bank Transfer')}
                className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg bg-white"
              >
                <option value="Easypaisa">Easypaisa</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#11181C] mb-1">Account / Mobile Number</label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="03001234567"
                className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#11181C] mb-1">Account Title</label>
              <input
                type="text"
                required
                value={accountTitle}
                onChange={(e) => setAccountTitle(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#11181C] mb-1">Amount (PKR)</label>
              <input
                type="number"
                required
                min={50}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder={`Max ${currentUser?.walletBalance || 0}`}
                className="w-full px-3 py-2.5 text-sm border border-[#DFE5E1] rounded-lg font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
            >
              Submit Withdrawal Request
            </button>
          </form>

          <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
            <h3 className="font-display text-lg font-bold text-[#11181C] mb-3">Withdrawal History</h3>
            {myWithdrawals.length === 0 ? (
              <p className="text-xs text-[#52605A]">No withdrawal requests yet.</p>
            ) : (
              <div className="divide-y divide-[#EEF2EF]">
                {myWithdrawals.map((w) => (
                  <div key={w.id} className="py-3 flex items-center justify-between text-xs gap-2">
                    <div>
                      <div className="font-semibold text-[#11181C]">
                        {w.method} · <span className="font-mono">{w.accountNumber}</span>
                      </div>
                      <div className="text-[#52605A]">{formatDateShort(w.createdAt)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-semibold text-[#11181C]">{formatPKR(w.amount)}</div>
                      <div
                        className={`capitalize font-medium ${
                          w.status === 'paid'
                            ? 'text-[#065F46]'
                            : w.status === 'rejected'
                              ? 'text-[#B91C1C]'
                              : 'text-[#B45309]'
                        }`}
                      >
                        {w.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const ProfileView: React.FC<{
  onSwitchToOwner: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
}> = ({ onSwitchToOwner, onOpenAdmin, onOpenAuth }) => {
  const { currentUser, updateCurrentUserProfile, logout } = useStore();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(currentUser?.firstName || '');
  const [lastName, setLastName] = useState(currentUser?.lastName || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [city, setCity] = useState(currentUser?.city || 'Swabi');
  const [village, setVillage] = useState(currentUser?.village || 'Dagai');

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <EmptyState
          title="Sign in to view your profile"
          description="Access your saved village address, pickup orders, rewards wallet, and switch to your Owner Dashboard."
          actionLabel="Sign In or Register"
          onAction={onOpenAuth}
        />
        <button
          type="button"
          onClick={onOpenAdmin}
          className="w-full mt-4 py-2.5 text-xs font-medium text-[#52605A] hover:text-[#065F46] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          Admin Panel
        </button>
      </div>
    );
  }

  const cityObj = CITIES.find((c) => c.name === city) || CITIES[0];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({ firstName, lastName, address, city, village });
    setEditing(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12 space-y-6">
      <div className="bg-white border border-[#DFE5E1] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#065F46] text-white font-display text-2xl font-bold flex items-center justify-center shrink-0">
              {currentUser.firstName.slice(0, 1).toUpperCase()}
              {currentUser.lastName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#11181C]">
                {currentUser.firstName} {currentUser.lastName}
              </h1>
              <p className="text-xs text-[#52605A] mt-0.5">
                {currentUser.contact} · {currentUser.role.replace('_', ' ')}
              </p>
              <p className="text-xs text-[#065F46] font-medium mt-1">
                {currentUser.address || `${currentUser.village}, ${currentUser.city}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="px-4 py-2 text-xs font-medium border border-[#DFE5E1] hover:bg-[#F6F8F6] rounded-lg cursor-pointer self-start"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="mt-6 pt-5 border-t border-[#EEF2EF] space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First Name"
                className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
              />
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last Name"
                className="px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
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
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street / Bazaar address"
              className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg"
            />
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        )}
      </div>

      {/* Switch to Owner Dashboard Card */}
      <button
        type="button"
        onClick={onSwitchToOwner}
        className="w-full text-left p-5 bg-white border border-[#DFE5E1] hover:border-[#065F46] rounded-xl transition-colors cursor-pointer group flex items-center gap-4"
      >
        <div className="w-12 h-12 rounded-xl bg-[#E8F3EE] text-[#065F46] flex items-center justify-center shrink-0">
          <Store className="w-6 h-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-bold text-[#11181C] group-hover:text-[#065F46]">
            Switch to Owner Dashboard
          </h2>
          <p className="text-xs text-[#52605A] mt-0.5 leading-relaxed">
            Post products &amp; offers, manage pickup orders, track expiry stock, Khata credit ledger, loyalty &amp; paid ads.
          </p>
        </div>
        <ArrowRight className="w-5 h-5 text-[#52605A] group-hover:text-[#065F46] shrink-0" />
      </button>

      <button
        type="button"
        onClick={logout}
        className="w-full py-3 text-sm font-medium text-[#B91C1C] bg-white border border-[#DFE5E1] hover:bg-[#FEF2F2] rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>

      <button
        type="button"
        onClick={onOpenAdmin}
        className="w-full py-2.5 text-xs font-medium text-[#52605A] hover:text-[#065F46] inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Lock className="w-3.5 h-3.5" />
        Admin Panel
      </button>
    </div>
  );
};
