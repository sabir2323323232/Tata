import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Heart,
  MessageCircle,
  ShoppingBasket,
  UtensilsCrossed,
  Coffee,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
  Send,
  CheckCircle2,
  Store,
} from 'lucide-react';
import { MainCategory, Product } from '../types/marketplace';
import { useStore } from '../context/StoreContext';
import { CITIES, distanceKm, findVillageCoords, formatDistance } from '../data/locations';
import { categoryLabel, formatPKR, formatTimeAgo } from '../lib/helpers';
import { SafeImage, StarRating, EmptyState } from './BrandUI';

interface CustomerMarketplaceProps {
  selectedProductId: string | null;
  onSelectProduct: (id: string | null) => void;
  onRequireAuth: () => void;
}

export const CustomerMarketplace: React.FC<CustomerMarketplaceProps> = ({
  selectedProductId,
  onSelectProduct,
  onRequireAuth,
}) => {
  const {
    state,
    currentUser,
    selectedCity,
    selectedVillage,
    setSelectedLocation,
    toggleLikeProduct,
    addProductComment,
    placePickupOrder,
  } = useStore();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | MainCategory>('all');
  const [shopNameFilter, setShopNameFilter] = useState('');
  const [radiusKm, setRadiusKm] = useState<number>(25); // default generous; user can lock to 1 km!
  const [filterOpen, setFilterOpen] = useState(false);

  // Local filter draft inside modal
  const [draftCity, setDraftCity] = useState(selectedCity);
  const [draftVillage, setDraftVillage] = useState(selectedVillage);
  const [draftShop, setDraftShop] = useState(shopNameFilter);
  const [draftCategory, setDraftCategory] = useState<'all' | MainCategory>(activeCategory);
  const [draftRadius, setDraftRadius] = useState<number>(radiusKm);

  // Banner Carousel
  const approvedAds = useMemo(
    () => state.bannerAds.filter((ad) => ad.status === 'approved'),
    [state.bannerAds]
  );
  const [bannerIndex, setBannerIndex] = useState(0);

  useEffect(() => {
    if (approvedAds.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % approvedAds.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [approvedAds.length]);

  const userCoords = useMemo(
    () => findVillageCoords(selectedCity, selectedVillage),
    [selectedCity, selectedVillage]
  );

  // Filter & sort mixed feed by exact search match + proximity
  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const s = shopNameFilter.trim().toLowerCase();

    return state.products
      .map((p) => ({
        ...p,
        km: distanceKm(userCoords.lat, userCoords.lng, p.lat, p.lng),
      }))
      .filter((p) => {
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        if (s && !p.shopName.toLowerCase().includes(s)) return false;
        if (radiusKm > 0 && radiusKm < 200 && p.km > radiusKm) return false;
        if (q) {
          const hay = `${p.title} ${p.description} ${p.shopName} ${p.village} ${p.city} ${categoryLabel(p.category)}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => a.km - b.km);
  }, [state.products, query, activeCategory, shopNameFilter, radiusKm, userCoords]);

  const selectedProduct = useMemo(
    () => state.products.find((p) => p.id === selectedProductId) || null,
    [state.products, selectedProductId]
  );

  const openFilterModal = () => {
    setDraftCity(selectedCity);
    setDraftVillage(selectedVillage);
    setDraftShop(shopNameFilter);
    setDraftCategory(activeCategory);
    setDraftRadius(radiusKm);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setSelectedLocation(draftCity, draftVillage);
    setShopNameFilter(draftShop);
    setActiveCategory(draftCategory);
    setRadiusKm(draftRadius);
    setFilterOpen(false);
  };

  const draftCityObj = CITIES.find((c) => c.name === draftCity) || CITIES[0];

  const categories: {
    key: MainCategory;
    title: string;
    subtitle: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      key: 'grocery',
      title: 'Grocery & Kiryana',
      subtitle: 'Sugar, rice, oil, dairy & daily staples',
      Icon: ShoppingBasket,
    },
    {
      key: 'hotel_food',
      title: 'Hotels & Food',
      subtitle: 'Karahi, chapli kabab, naan & family meals',
      Icon: UtensilsCrossed,
    },
    {
      key: 'cafes',
      title: 'Cafes & Snacks',
      subtitle: 'Cardamom chai, bakery & fresh snacks',
      Icon: Coffee,
    },
  ];

  const activeBanner = approvedAds[bannerIndex % Math.max(1, approvedAds.length)];

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 pb-24 md:pb-12 space-y-5">
      {/* Search + Smart Filter Bar */}
      <section aria-label="Search marketplace">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#52605A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sugar, chicken karahi, chai, or shop name…"
              className="w-full pl-10 pr-9 py-3 text-sm bg-[#FFFFFF] border border-[#DFE5E1] rounded-xl text-[#11181C] placeholder:text-[#76847E] focus:outline-none focus:ring-2 focus:ring-[#065F46]/25 focus:border-[#065F46]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52605A] hover:text-[#11181C] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={openFilterModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium bg-[#FFFFFF] border border-[#DFE5E1] hover:border-[#065F46] rounded-xl text-[#11181C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#065F46]" />
            <span>
              {selectedVillage}, {selectedCity}
            </span>
          </button>
        </div>

        {/* Clean unboxed active filter metadata */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-xs text-[#52605A]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#065F46]" />
            Showing around {selectedVillage}, {selectedCity}
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setRadiusKm(radiusKm === 1 ? 25 : 1)}
            className={`font-medium cursor-pointer hover:underline ${
              radiusKm === 1 ? 'text-[#065F46]' : 'text-[#52605A]'
            }`}
          >
            {radiusKm === 1 ? 'Within 1 km only (tap to expand)' : radiusKm >= 200 ? 'All distances' : `Within ${radiusKm} km`}
          </button>
          {shopNameFilter && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#11181C]">Shop: {shopNameFilter}</span>
            </>
          )}
          {(activeCategory !== 'all' || shopNameFilter || query || radiusKm !== 25) && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setShopNameFilter('');
                  setQuery('');
                  setRadiusKm(25);
                }}
                className="text-[#065F46] font-medium hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </>
          )}
        </div>
      </section>

      {/* 3 Main Categories — Single Horizontal Row */}
      <section aria-label="Main categories">
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'all'
                ? 'bg-[#065F46] border-[#065F46] text-white'
                : 'bg-[#FFFFFF] border-[#DFE5E1] text-[#11181C] hover:border-[#065F46]/60'
            }`}
          >
            All
          </button>
          {categories.map(({ key, title, Icon }) => {
            const active = activeCategory === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveCategory(active ? 'all' : key)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#065F46] border-[#065F46] text-white'
                    : 'bg-[#FFFFFF] border-[#DFE5E1] text-[#11181C] hover:border-[#065F46]/60'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#065F46]'}`} />
                <span>{title}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clean Banner Ads Carousel — Minimal text + clickable Owner account to order */}
      {activeBanner && (
        <section aria-label="Featured promotions" className="relative rounded-2xl overflow-hidden border border-[#DFE5E1] bg-[#11181C]">
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (!currentUser) {
                onRequireAuth();
                return;
              }
              const ownerProduct = state.products.find(
                (p) => p.shopId === activeBanner.shopId || p.ownerId === activeBanner.ownerId
              );
              if (ownerProduct) {
                onSelectProduct(ownerProduct.id);
              } else {
                setShopNameFilter(activeBanner.shopName);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!currentUser) {
                  onRequireAuth();
                  return;
                }
                const ownerProduct = state.products.find(
                  (p) => p.shopId === activeBanner.shopId || p.ownerId === activeBanner.ownerId
                );
                if (ownerProduct) {
                  onSelectProduct(ownerProduct.id);
                } else {
                  setShopNameFilter(activeBanner.shopName);
                }
              }
            }}
            className="relative h-44 sm:h-60 lg:h-72 w-full cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46]"
          >
            <SafeImage
              src={activeBanner.imageUrl}
              alt={activeBanner.title}
              fallbackLabel={activeBanner.shopName}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-6 flex items-end justify-between gap-2.5 sm:gap-3">
              <div className="text-white min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-medium text-white/95">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Store className="w-3 h-3 shrink-0" />
                    <span className="truncate font-semibold">{activeBanner.shopName}</span>
                  </span>
                  <span className="text-white/60">·</span>
                  <span className="inline-flex items-center gap-1 truncate text-white/85">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{activeBanner.village}, {activeBanner.city}</span>
                  </span>
                </div>
                <h2 className="font-display text-base sm:text-2xl font-bold leading-snug truncate mt-0.5">
                  {activeBanner.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(activeBanner.priceHighlight || activeBanner.price) && (
                  <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-white text-[#11181C] font-mono text-[11px] sm:text-sm font-semibold tabular-nums whitespace-nowrap">
                    {activeBanner.priceHighlight || formatPKR(activeBanner.price)}
                  </span>
                )}
                {approvedAds.length > 1 && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBannerIndex((prev) => (prev - 1 + approvedAds.length) % approvedAds.length);
                      }}
                      className="w-8 h-8 rounded-lg bg-black/35 hover:bg-black/55 text-white backdrop-blur-sm flex items-center justify-center cursor-pointer"
                      aria-label="Previous offer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBannerIndex((prev) => (prev + 1) % approvedAds.length);
                      }}
                      className="w-8 h-8 rounded-lg bg-black/35 hover:bg-black/55 text-white backdrop-blur-sm flex items-center justify-center cursor-pointer"
                      aria-label="Next offer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {approvedAds.length > 1 && (
            <div className="absolute top-3 right-3 flex items-center gap-1.5 sm:hidden">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBannerIndex((prev) => (prev - 1 + approvedAds.length) % approvedAds.length);
                }}
                className="w-7 h-7 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
                aria-label="Previous offer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBannerIndex((prev) => (prev + 1) % approvedAds.length);
                }}
                className="w-7 h-7 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
                aria-label="Next offer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Mixed Nearby Products Feed — Mobile-App 2-Column Grid */}
      <section aria-label="Nearby products and offers">
        <div className="flex items-baseline justify-between gap-4 mb-3.5">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#11181C]">
            {activeCategory === 'all' ? 'Nearby Offers' : categoryLabel(activeCategory)}
          </h2>
          <span className="text-xs font-medium text-[#52605A] tabular-nums">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
            {filteredProducts.some((p) => p.isDemo) ? ' · Sample preview' : ''}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <EmptyState
            title="No matching listings nearby"
            description={`We couldn't find items matching your filters around ${selectedVillage}, ${selectedCity}. Try expanding the distance radius or switching categories.`}
            actionLabel="Show All Nearby Listings"
            onAction={() => {
              setQuery('');
              setShopNameFilter('');
              setActiveCategory('all');
              setRadiusKm(200);
            }}
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product) => {
              const liked = currentUser ? product.likes.includes(currentUser.id) : false;
              const avgRating =
                product.comments.length > 0
                  ? product.comments.reduce((acc, c) => acc + c.rating, 0) / product.comments.length
                  : 0;

              return (
                <article
                  key={product.id}
                  className="group bg-[#FFFFFF] border border-[#DFE5E1] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => (currentUser ? onSelectProduct(product.id) : onRequireAuth())}
                    className="block relative aspect-square sm:aspect-[4/3] w-full bg-[#EEF2EF] overflow-hidden text-left cursor-pointer"
                  >
                    <SafeImage
                      src={product.images[0]}
                      alt={product.title}
                      fallbackLabel={product.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {product.isOffer && product.offerLabel && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold bg-[#11181C]/80 text-white rounded">
                        {product.offerLabel}
                      </span>
                    )}
                  </button>

                  <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
                    <div className="text-[10px] sm:text-[11px] text-[#52605A] truncate">
                      {product.village} · <span className="tabular-nums">{formatDistance(product.km)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => (currentUser ? onSelectProduct(product.id) : onRequireAuth())}
                      className="text-left mt-1 cursor-pointer"
                    >
                      <h3 className="font-display text-xs sm:text-sm font-bold text-[#11181C] group-hover:text-[#065F46] transition-colors leading-snug line-clamp-2">
                        {product.title}
                      </h3>
                    </button>

                    <div className="text-[10px] sm:text-[11px] text-[#52605A] mt-0.5 truncate">
                      {product.shopName}
                    </div>

                    <div className="mt-auto pt-2.5 flex items-center justify-between gap-1.5 border-t border-[#EEF2EF]">
                      <div className="min-w-0">
                        <div className="font-mono text-xs sm:text-sm font-semibold text-[#065F46] tabular-nums truncate">
                          {formatPKR(product.price)}
                        </div>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <div className="font-mono text-[10px] text-[#76847E] line-through tabular-nums truncate">
                            {formatPKR(product.originalPrice)}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => (currentUser ? toggleLikeProduct(product.id) : onRequireAuth())}
                          className={`inline-flex items-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            liked ? 'text-[#B91C1C]' : 'text-[#52605A] hover:text-[#11181C]'
                          }`}
                          aria-label={`Like ${product.title}`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-[#B91C1C]' : ''}`} />
                          <span className="tabular-nums">{product.likes.length}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => (currentUser ? onSelectProduct(product.id) : onRequireAuth())}
                          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#52605A] hover:text-[#11181C] cursor-pointer"
                          aria-label={`Comments on ${product.title}`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{product.comments.length}</span>
                        </button>
                      </div>
                    </div>

                    {avgRating > 0 && (
                      <div className="mt-1.5 hidden sm:flex items-center gap-1 text-[11px] text-[#52605A]">
                        <StarRating rating={avgRating} />
                        <span className="tabular-nums">{avgRating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Location & Smart Filter Modal */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-[#11181C]/40 backdrop-blur-[1px]" onClick={() => setFilterOpen(false)} />
          <div className="relative bg-[#FFFFFF] border border-[#DFE5E1] rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg font-bold text-[#11181C]">Location &amp; Search Filter</h3>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="p-1.5 rounded-lg text-[#52605A] hover:bg-[#EEF2EF] cursor-pointer"
                aria-label="Close filter"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">City (5 Cities)</label>
                <select
                  value={draftCity}
                  onChange={(e) => {
                    const next = CITIES.find((c) => c.name === e.target.value);
                    setDraftCity(e.target.value);
                    setDraftVillage(next?.villages[0]?.name || '');
                  }}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                >
                  {CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.villages.length} villages / areas)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">Village / Area</label>
                <select
                  value={draftVillage}
                  onChange={(e) => setDraftVillage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                >
                  {draftCityObj.villages.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">Category</label>
                <select
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value as 'all' | MainCategory)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                >
                  <option value="all">All Categories (Mixed)</option>
                  <option value="grocery">Grocery &amp; Kiryana</option>
                  <option value="hotel_food">Hotels &amp; Food</option>
                  <option value="cafes">Cafes &amp; Snacks</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">Shop Name (optional)</label>
                <input
                  type="text"
                  value={draftShop}
                  onChange={(e) => setDraftShop(e.target.value)}
                  placeholder="e.g., Al-Madina or Shinwari"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">Nearby Radius</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { val: 1, label: '1 km' },
                    { val: 5, label: '5 km' },
                    { val: 25, label: '25 km' },
                    { val: 200, label: 'All' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setDraftRadius(opt.val)}
                      className={`py-2 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                        draftRadius === opt.val
                          ? 'bg-[#065F46] border-[#065F46] text-white'
                          : 'bg-white border-[#DFE5E1] text-[#11181C] hover:border-[#065F46]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="flex-1 py-2.5 text-sm font-medium text-[#52605A] border border-[#DFE5E1] rounded-lg hover:bg-[#F6F8F6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyFilters}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
              >
                Search Nearby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail, Reviews & Pickup Order Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          userCoords={userCoords}
          onClose={() => onSelectProduct(null)}
          onRequireAuth={onRequireAuth}
          onToggleLike={toggleLikeProduct}
          onAddComment={addProductComment}
          onPlaceOrder={placePickupOrder}
        />
      )}
    </div>
  );
};

interface ProductDetailModalProps {
  product: Product;
  userCoords: { lat: number; lng: number };
  onClose: () => void;
  onRequireAuth: () => void;
  onToggleLike: (id: string) => void;
  onAddComment: (id: string, rating: number, text: string) => void;
  onPlaceOrder: (product: Product, quantity: number, pickupNote?: string) => unknown;
}

const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  userCoords,
  onClose,
  onRequireAuth,
  onToggleLike,
  onAddComment,
  onPlaceOrder,
}) => {
  const { currentUser, state } = useStore();
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [pickupNote, setPickupNote] = useState('');
  const [orderPlaced, setOrderPlaced] = useState(false);

  const [rating, setRating] = useState(5);
  const [commentText, setCommentText] = useState('');

  const shop = state.shops.find((s) => s.id === product.shopId);
  const km = distanceKm(userCoords.lat, userCoords.lng, product.lat, product.lng);
  const liked = currentUser ? product.likes.includes(currentUser.id) : false;

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const created = onPlaceOrder(product, qty, pickupNote);
    if (created) {
      setOrderPlaced(true);
    }
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!commentText.trim()) return;
    onAddComment(product.id, rating, commentText);
    setCommentText('');
    setRating(5);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="fixed inset-0 bg-[#11181C]/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-[#FFFFFF] border border-[#DFE5E1] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-lg bg-white/90 hover:bg-white border border-[#DFE5E1] flex items-center justify-center text-[#11181C] cursor-pointer"
          aria-label="Close product details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Gallery */}
          <div className="bg-[#F6F8F6] p-4 sm:p-6 flex flex-col">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EEF2EF]">
              <SafeImage
                src={product.images[imgIdx] || product.images[0]}
                alt={product.title}
                fallbackLabel={product.title}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 mt-3">
                {product.images.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setImgIdx(idx)}
                    className={`w-16 h-12 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      imgIdx === idx ? 'border-[#065F46]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={url} alt={`${product.title} view ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-[#DFE5E1] text-xs text-[#52605A] space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#11181C]">
                <Store className="w-4 h-4 text-[#065F46]" />
                {product.shopName}
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {shop?.address || `${product.village}, ${product.city}`} · {formatDistance(km)}
              </div>
              {shop?.openingHours && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Open: {shop.openingHours}
                </div>
              )}
            </div>
          </div>

          {/* Purchase & Details */}
          <div className="p-5 sm:p-6 flex flex-col">
            <div className="text-xs text-[#52605A] mb-1">
              {categoryLabel(product.category)}
              {product.unit ? ` · ${product.unit}` : ''}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#11181C] leading-tight">
              {product.title}
            </h2>
            <div className="flex items-baseline gap-2.5 mt-3">
              <span className="font-mono text-2xl font-semibold text-[#065F46] tabular-nums">
                {formatPKR(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="font-mono text-sm text-[#76847E] line-through tabular-nums">
                  {formatPKR(product.originalPrice)}
                </span>
              )}
            </div>

            <p className="text-sm text-[#52605A] mt-3 leading-relaxed">{product.description}</p>

            {product.validUntil && (
              <p className="text-xs text-[#B45309] font-medium mt-2">
                Offer valid until {product.validUntil}
              </p>
            )}

            <div className="flex items-center gap-4 mt-4 pb-4 border-b border-[#EEF2EF]">
              <button
                type="button"
                onClick={() => (currentUser ? onToggleLike(product.id) : onRequireAuth())}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                  liked
                    ? 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C]'
                    : 'border-[#DFE5E1] text-[#52605A] hover:text-[#11181C]'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-[#B91C1C]' : ''}`} />
                {liked ? 'Liked' : 'Like'} ({product.likes.length})
              </button>
              <span className="text-xs text-[#52605A] tabular-nums">
                {product.comments.length} {product.comments.length === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {/* Pickup Order Module */}
            {orderPlaced ? (
              <div className="mt-5 p-4 rounded-xl bg-[#E8F3EE] border border-[#065F46]/25">
                <div className="flex items-center gap-2 text-sm font-bold text-[#065F46]">
                  <CheckCircle2 className="w-5 h-5" />
                  Order Sent for Shop Pickup!
                </div>
                <p className="text-xs text-[#11181C] mt-1.5 leading-relaxed">
                  {product.shopName} has received your order. Your items will be prepared in{' '}
                  <strong>10–15 minutes</strong>. You will get a notification when it is ready to pick up.
                </p>
              </div>
            ) : (
              <form onSubmit={handleOrder} className="mt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#11181C]">Quantity</label>
                  <div className="inline-flex items-center border border-[#DFE5E1] rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-1.5 text-sm font-semibold hover:bg-[#EEF2EF] cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-3.5 py-1.5 text-sm font-mono tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="px-3 py-1.5 text-sm font-semibold hover:bg-[#EEF2EF] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                  placeholder="Optional pickup note (e.g., arriving in 10 mins)"
                  className="w-full px-3 py-2 text-xs border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30"
                />
                <button
                  type="submit"
                  className="w-full py-3 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors cursor-pointer"
                >
                  Place Pickup Order · {formatPKR(product.price * qty)}
                </button>
                <p className="text-[11px] text-[#52605A] text-center">
                  Ready in 10–15 minutes at {product.shopName}. Pay on pickup.
                </p>
              </form>
            )}
          </div>
        </div>

        {/* Reviews & Comments Section */}
        <div className="p-5 sm:p-6 border-t border-[#DFE5E1] bg-[#F6F8F6]/60">
          <h3 className="font-display text-base font-bold text-[#11181C] mb-3">
            Customer Reviews &amp; Comments
          </h3>

          <form onSubmit={handleReview} className="mb-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-[#52605A]">Your rating:</span>
              <StarRating rating={rating} interactive onChange={setRating} size="md" />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a review or ask about freshness…"
                className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                Post
              </button>
            </div>
          </form>

          {product.comments.length === 0 ? (
            <p className="text-xs text-[#52605A]">No reviews yet. Be the first to review this item.</p>
          ) : (
            <div className="space-y-3">
              {product.comments.map((c) => (
                <div key={c.id} className="bg-white border border-[#DFE5E1] rounded-lg p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#11181C]">{c.userName}</span>
                      <StarRating rating={c.rating} />
                    </div>
                    <span className="text-[11px] text-[#52605A]">{formatTimeAgo(c.createdAt)}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#52605A] mt-1.5">{c.text}</p>
                  {c.ownerReply && (
                    <div className="mt-2 pt-2 border-t border-[#EEF2EF] text-xs text-[#065F46]">
                      <span className="font-semibold">Shop reply:</span> {c.ownerReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
