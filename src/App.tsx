/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AppView, CustomerTab, UserRole } from './types/marketplace';
import { CustomerHeader } from './components/Header';
import { CustomerMarketplace } from './components/CustomerMarketplace';
import {
  NearbyShopsView,
  MyOrdersView,
  RewardsWalletView,
  ProfileView,
} from './components/CustomerViews';
import { OwnerDashboard } from './components/OwnerDashboard';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { ToastContainer } from './components/BrandUI';

function isAdminUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path === '/admin' || path.startsWith('/admin/') || hash === '#admin' || params.get('admin') === '1';
}

const MarketplaceShell: React.FC = () => {
  const { toasts, dismissToast, currentUser } = useStore();
  const [view, setView] = useState<AppView>(() => (isAdminUrl() ? 'admin' : 'customer'));
  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  useEffect(() => {
    const onUrlChange = () => {
      if (isAdminUrl()) setView('admin');
    };
    window.addEventListener('hashchange', onUrlChange);
    window.addEventListener('popstate', onUrlChange);
    return () => {
      window.removeEventListener('hashchange', onUrlChange);
      window.removeEventListener('popstate', onUrlChange);
    };
  }, []);

  const handleAuthSuccess = (role: UserRole) => {
    if (role === 'shop_owner' || role === 'hotel_owner' || role === 'cafe_owner') {
      setView('owner');
    } else {
      setView('customer');
      setCustomerTab('home');
    }
  };

  const handleOpenProductFromNotif = (productId: string) => {
    setView('customer');
    setCustomerTab('home');
    setSelectedProductId(productId);
  };

  if (view === 'auth') {
    return (
      <>
        <AuthView
          onSuccess={handleAuthSuccess}
          onCancel={() => setView('customer')}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (view === 'admin') {
    return (
      <>
        <AdminPanel
          onBackToMarketplace={() => {
            if (window.location.hash === '#admin') {
              window.history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            setView('customer');
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (view === 'owner') {
    if (!currentUser) {
      return (
        <>
          <AuthView
            onSuccess={handleAuthSuccess}
            onCancel={() => setView('customer')}
          />
          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </>
      );
    }
    return (
      <>
        <OwnerDashboard onBackToCustomer={() => setView('customer')} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F6] text-[#11181C]">
      <CustomerHeader
        activeTab={customerTab}
        onTabChange={(t) => {
          setCustomerTab(t);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenProductFromNotif={handleOpenProductFromNotif}
        onOpenAuth={() => setView('auth')}
      />

      <main className="flex-1">
        {customerTab === 'home' && (
          <CustomerMarketplace
            selectedProductId={selectedProductId}
            onSelectProduct={setSelectedProductId}
            onRequireAuth={() => setView('auth')}
          />
        )}
        {customerTab === 'nearby' && (
          <NearbyShopsView
            onViewShopProduct={(productId) => {
              setSelectedProductId(productId);
              setCustomerTab('home');
            }}
          />
        )}
        {customerTab === 'orders' && (
          <MyOrdersView onBrowse={() => setCustomerTab('home')} />
        )}
        {customerTab === 'rewards' && (
          <RewardsWalletView onRequireAuth={() => setView('auth')} />
        )}
        {customerTab === 'profile' && (
          <ProfileView
            onSwitchToOwner={() => setView('owner')}
            onOpenAdmin={() => setView('admin')}
            onOpenAuth={() => setView('auth')}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-[#DFE5E1] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#52605A]">
          <span className="font-display font-bold text-[#065F46]">Tata Marketplace</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setCustomerTab('home')}
              className="hover:text-[#11181C] cursor-pointer"
            >
              Browse Feed
            </button>
            <button
              type="button"
              onClick={() => setCustomerTab('nearby')}
              className="hover:text-[#11181C] cursor-pointer"
            >
              Nearby Shops
            </button>
            <button
              type="button"
              onClick={() => setView('owner')}
              className="hover:text-[#11181C] cursor-pointer"
            >
              Owner Dashboard
            </button>
            <button
              type="button"
              onClick={() => setView('admin')}
              className="hover:text-[#065F46] inline-flex items-center gap-1 cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              Admin
            </button>
          </div>
          <span>© {new Date().getFullYear()} Tata Marketplace</span>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MarketplaceShell />
    </StoreProvider>
  );
}
