import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardLayout } from './components/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { ForgotPasswordPage, LoginPage, SignupPage } from './pages/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardHomePage } from './pages/dashboard/DashboardHomePage';
import { ProductsPage } from './pages/dashboard/ProductsPage';
import { ProductEditorPage } from './pages/dashboard/ProductEditorPage';
import { OrdersPage } from './pages/dashboard/OrdersPage';
import { OrderDetailPage } from './pages/dashboard/OrderDetailPage';
import { CustomersPage } from './pages/dashboard/CustomersPage';
import { DiscountsPage } from './pages/dashboard/DiscountsPage';
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage';
import { MarketingPage } from './pages/dashboard/MarketingPage';
import { NavigationManagerPage, PagesManagerPage } from './pages/dashboard/ContentAndNavPages';
import { ThemesPage } from './pages/dashboard/ThemesPage';
import { StorefrontBuilderPage } from './pages/dashboard/StorefrontBuilderPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { StorefrontShell } from './pages/storefront/StorefrontShell';
import {
  StorefrontCartPage,
  StorefrontCatalogPage,
  StorefrontCheckoutPage,
  StorefrontHomePage,
  StorefrontProductPage,
  StorefrontStaticPage,
} from './pages/storefront/StorefrontPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F8] text-sm text-[#5C6470]">
        Loading workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireStore({ children }: { children: React.ReactNode }) {
  const { stores, storesLoading } = useAuth();
  if (storesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F8] text-sm text-[#5C6470]">
        Loading store...
      </div>
    );
  }
  if (stores.length === 0) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="/onboarding"
                element={
                  <RequireAuth>
                    <OnboardingPage />
                  </RequireAuth>
                }
              />

              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <RequireStore>
                      <DashboardLayout />
                    </RequireStore>
                  </RequireAuth>
                }
              >
                <Route index element={<DashboardHomePage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="orders/:id" element={<OrderDetailPage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="products/new" element={<ProductEditorPage />} />
                <Route path="products/:id" element={<ProductEditorPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="content" element={<PagesManagerPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="marketing" element={<MarketingPage />} />
                <Route path="discounts" element={<DiscountsPage />} />
                <Route path="online-store" element={<StorefrontBuilderPage />} />
                <Route path="themes" element={<ThemesPage />} />
                <Route path="pages" element={<PagesManagerPage />} />
                <Route path="navigation" element={<NavigationManagerPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="/store/:storeSlug" element={<StorefrontShell />}>
                <Route index element={<StorefrontHomePage />} />
                <Route path="products" element={<StorefrontCatalogPage />} />
                <Route path="products/:productSlug" element={<StorefrontProductPage />} />
                <Route path="collections/:collectionSlug" element={<StorefrontCatalogPage />} />
                <Route path="pages/:pageSlug" element={<StorefrontStaticPage />} />
                <Route path="cart" element={<StorefrontCartPage />} />
                <Route path="checkout" element={<StorefrontCheckoutPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                fontSize: '13px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
              },
            }}
          />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
