/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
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
import { AuthView } from './components/AuthView';
import { ToastContainer } from './components/BrandUI';

const MarketplaceShell: React.FC = () => {
  const { toasts, dismissToast, currentUser } = useStore();
  const [view, setView] = useState<AppView>('customer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setView('auth');
  };

  const handleAuthSuccess = (role: UserRole) => {
    if (role === 'shop_owner' || role === 'hotel_owner' || role === 'cafe_owner') {
      setView('owner');
    } else {
      setView('customer');
      setCustomerTab('home');
    }
  };

  const handleOpenProductFromNotif = (productId: string) => {
    if (!currentUser) {
      openAuth('login');
      return;
    }
    setView('customer');
    setCustomerTab('home');
    setSelectedProductId(productId);
  };

  const handleTabChange = (t: CustomerTab) => {
    if (t !== 'home' && !currentUser) {
      openAuth('login');
      return;
    }
    setCustomerTab(t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'auth') {
    return (
      <>
        <AuthView
          initialMode={authMode}
          onSuccess={handleAuthSuccess}
          onCancel={() => setView('customer')}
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
        onTabChange={handleTabChange}
        onOpenProductFromNotif={handleOpenProductFromNotif}
        onOpenAuth={openAuth}
      />

      <main className="flex-1">
        {customerTab === 'home' && (
          <CustomerMarketplace
            selectedProductId={selectedProductId}
            onSelectProduct={setSelectedProductId}
            onRequireAuth={() => openAuth('login')}
          />
        )}
        {customerTab === 'nearby' && (
          <NearbyShopsView
            onViewShopProduct={(productId) => {
              if (!currentUser) {
                openAuth('login');
                return;
              }
              setSelectedProductId(productId);
              setCustomerTab('home');
            }}
          />
        )}
        {customerTab === 'orders' && (
          <MyOrdersView onBrowse={() => setCustomerTab('home')} />
        )}
        {customerTab === 'rewards' && (
          <RewardsWalletView onRequireAuth={() => openAuth('login')} />
        )}
        {customerTab === 'profile' && (
          <ProfileView
            onSwitchToOwner={() => setView('owner')}
            onOpenAuth={() => openAuth('login')}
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
