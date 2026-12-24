import React, { useState } from 'react';
import {
  Bell,
  Home,
  MapPin,
  Package,
  Gift,
  User,
  X,
  CheckCheck,
  Tag,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { CustomerTab, AppNotification } from '../types/marketplace';
import { useStore } from '../context/StoreContext';
import { formatTimeAgo } from '../lib/helpers';

interface HeaderProps {
  activeTab: CustomerTab;
  onTabChange: (tab: CustomerTab) => void;
  onOpenProductFromNotif: (productId: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const CustomerHeader: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onOpenProductFromNotif,
  onOpenAuth,
}) => {
  const { state, currentUser, markNotificationRead, markAllNotificationsRead } = useStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const uid = currentUser?.id || 'guest';
  const relevantNotifs = state.notifications.filter((n) => {
    if (n.recipientRole === 'customer') return true;
    if (n.recipientRole === 'user' && currentUser && n.recipientUserId === currentUser.id) return true;
    return false;
  });
  const unreadCount = relevantNotifs.filter((n) => !n.readBy.includes(uid)).length;

  const navItems: { key: CustomerTab; label: string }[] = [
    { key: 'home', label: 'Home' },
    { key: 'nearby', label: 'Nearby' },
    { key: 'orders', label: 'Orders' },
    { key: 'rewards', label: 'Rewards' },
  ];

  const handleNotifClick = (n: AppNotification) => {
    markNotificationRead(n.id);
    setNotifOpen(false);
    if (n.productId) {
      onOpenProductFromNotif(n.productId);
    } else if (n.type === 'order') {
      onTabChange('orders');
    } else if (n.type === 'reward') {
      onTabChange('rewards');
    }
  };

  return (
    <>
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DFE5E1]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Single stylish brand wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className="font-display text-base sm:text-2xl font-extrabold tracking-tight text-[#065F46] whitespace-nowrap truncate min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] rounded"
          >
            Tata Marketplace
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52605A]">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onTabChange(item.key)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#065F46] font-semibold' : 'hover:text-[#11181C]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-[#065F46]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Notification bell + Account action */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative p-1.5 sm:p-2 rounded-lg text-[#52605A] hover:text-[#11181C] hover:bg-[#EEF2EF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 flex items-center justify-center rounded-full bg-[#B91C1C] text-white text-[9px] sm:text-[10px] font-semibold tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={() => onTabChange('profile')}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[110px] sm:max-w-none truncate cursor-pointer"
              >
                {currentUser.firstName}
              </button>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-sm font-semibold text-[#065F46] bg-white border border-[#DFE5E1] hover:bg-[#EEF2EF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF] border-t border-[#DFE5E1] grid grid-cols-5 h-14 px-1"
        aria-label="Primary navigation"
      >
        {[
          { key: 'home' as CustomerTab, label: 'Home', Icon: Home },
          { key: 'nearby' as CustomerTab, label: 'Nearby', Icon: MapPin },
          { key: 'orders' as CustomerTab, label: 'Orders', Icon: Package },
          { key: 'rewards' as CustomerTab, label: 'Rewards', Icon: Gift },
          { key: 'profile' as CustomerTab, label: 'Profile', Icon: User },
        ].map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onTabChange(key)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#065F46]' : 'text-[#52605A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Notification Slide-Over Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#11181C]/35 backdrop-blur-[1px]"
            onClick={() => setNotifOpen(false)}
          />
          <aside className="relative w-full max-w-md bg-[#FFFFFF] h-full shadow-2xl border-l border-[#DFE5E1] flex flex-col">
            <div className="px-5 py-4 border-b border-[#DFE5E1] flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#11181C]">Notifications</h2>
                <p className="text-xs text-[#52605A]">Nearby offers, order updates &amp; rewards</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#065F46] hover:underline px-2 py-1 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="p-1.5 rounded-lg text-[#52605A] hover:bg-[#EEF2EF] cursor-pointer"
                  aria-label="Close notifications"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2EF]">
              {relevantNotifs.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <Bell className="w-8 h-8 text-[#C7D1CB] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[#11181C]">No notifications yet</p>
                  <p className="text-xs text-[#52605A] mt-1">
                    When nearby shops post offers or update your orders, they appear here.
                  </p>
                </div>
              ) : (
                relevantNotifs.slice(0, 30).map((n) => {
                  const isUnread = !n.readBy.includes(uid);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleNotifClick(n)}
                      className={`w-full text-left px-5 py-4 hover:bg-[#F6F8F6] transition-colors flex items-start gap-3 cursor-pointer ${
                        isUnread ? 'bg-[#E8F3EE]/45' : ''
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#EEF2EF] flex items-center justify-center shrink-0 mt-0.5 text-[#065F46]">
                        {n.type === 'offer' ? (
                          <Tag className="w-4 h-4" />
                        ) : n.type === 'order' ? (
                          <ShoppingBag className="w-4 h-4" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm truncate ${isUnread ? 'font-semibold text-[#11181C]' : 'font-medium text-[#11181C]'}`}>
                            {n.title}
                          </span>
                          <span className="text-[11px] text-[#52605A] shrink-0 tabular-nums">
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#52605A] mt-1 leading-relaxed">{n.message}</p>
                        {n.village && (
                          <p className="text-[11px] text-[#065F46] font-medium mt-1.5">
                            {n.village}, {n.city}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
