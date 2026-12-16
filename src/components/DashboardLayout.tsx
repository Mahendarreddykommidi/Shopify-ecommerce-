import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  Home,
  LayoutTemplate,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Palette,
  Plus,
  Settings,
  ShoppingBag,
  Store as StoreIcon,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppStore } from '../store/useAppStore';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  end?: boolean;
}

const CORE_NAV: NavItem[] = [
  { label: 'Home', to: '/dashboard', icon: Home, end: true },
  { label: 'Orders', to: '/dashboard/orders', icon: ShoppingBag },
  { label: 'Products', to: '/dashboard/products', icon: Package },
  { label: 'Customers', to: '/dashboard/customers', icon: Users },
  { label: 'Content', to: '/dashboard/content', icon: FileText },
  { label: 'Analytics', to: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Marketing', to: '/dashboard/marketing', icon: Megaphone },
  { label: 'Discounts', to: '/dashboard/discounts', icon: Tag },
];

const CHANNEL_NAV: NavItem[] = [
  { label: 'Online Store', to: '/dashboard/online-store', icon: LayoutTemplate },
  { label: 'Themes', to: '/dashboard/themes', icon: Palette },
  { label: 'Pages', to: '/dashboard/pages', icon: FileText },
  { label: 'Navigation', to: '/dashboard/navigation', icon: Compass },
];

const BREADCRUMB_LABELS: Record<string, string> = {
  dashboard: 'Home',
  orders: 'Orders',
  products: 'Products',
  new: 'New product',
  customers: 'Customers',
  content: 'Content',
  analytics: 'Analytics',
  marketing: 'Marketing',
  discounts: 'Discounts',
  'online-store': 'Online Store',
  themes: 'Themes',
  pages: 'Pages',
  navigation: 'Navigation',
  settings: 'Settings',
};

export function DashboardLayout() {
  const { user, stores, activeStore, signOut } = useAuth();
  const { sidebarCollapsed, toggleSidebar, setActiveStoreId } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const segments = location.pathname.split('/').filter(Boolean);
  const sectionKey = segments[1] || 'dashboard';
  const currentTitle = BREADCRUMB_LABELS[sectionKey] || 'Dashboard';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setMobileOpen(false)}
        title={sidebarCollapsed ? item.label : undefined}
        className={({ isActive }) =>
          `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap ${
            isActive
              ? 'bg-[#ECF6F1] text-[#0F6B4B]'
              : 'text-[#3F4650] hover:bg-[#F1F2F4] hover:text-[#111315]'
          }`
        }
      >
        <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
      </NavLink>
    );
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E7EB]">
      <div className="h-14 flex items-center justify-between px-4 border-b border-[#E5E7EB] shrink-0">
        <Link
          to="/dashboard"
          className="flex items-center gap-2 font-semibold text-[15px] tracking-tight text-[#111315] whitespace-nowrap"
        >
          <span className="w-7 h-7 rounded-lg bg-[#0F6B4B] text-white flex items-center justify-center shrink-0">
            <StoreIcon className="w-3.5 h-3.5" strokeWidth={2} />
          </span>
          {!sidebarCollapsed && <span>Kestrel</span>}
        </Link>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          className="hidden lg:flex p-1.5 rounded-md text-[#5C6470] hover:bg-[#F3F4F6] hover:text-[#111315] cursor-pointer"
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-[#5C6470] hover:bg-[#F3F4F6] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!sidebarCollapsed && activeStore && (
        <div className="px-3 pt-3 pb-2">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Select store"
              value={activeStore.id}
              onChange={(e) => setActiveStoreId(e.target.value)}
              className="flex-1 min-w-0 text-xs font-medium text-[#111315] bg-[#F6F7F8] border border-[#E5E7EB] rounded-lg px-2.5 py-2 truncate cursor-pointer"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <Link
              to="/onboarding"
              title="Create another store"
              className="p-2 border border-[#E5E7EB] rounded-lg text-[#5C6470] hover:text-[#111315] hover:bg-[#F6F7F8] shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        <div className="space-y-0.5">{CORE_NAV.map(renderNavLink)}</div>
        <div>
          {!sidebarCollapsed && (
            <p className="px-3 mb-1.5 text-xs font-medium text-[#6B7280]">Sales channels</p>
          )}
          <div className="space-y-0.5">{CHANNEL_NAV.map(renderNavLink)}</div>
        </div>
      </nav>

      <div className="p-3 border-t border-[#E5E7EB] space-y-1 shrink-0">
        {renderNavLink({ label: 'Settings', to: '/dashboard/settings', icon: Settings })}
        <button
          type="button"
          onClick={handleSignOut}
          title={sidebarCollapsed ? 'Sign out' : undefined}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium text-[#5C6470] hover:bg-[#F1F2F4] hover:text-[#111315] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          {!sidebarCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7F8] text-[#111315]">
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-150 no-print ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-[260px] max-w-[82vw] h-full">{sidebarBody}</div>
          <button
            type="button"
            aria-label="Close backdrop"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/35 cursor-pointer"
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E5E7EB] px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#5C6470] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#5C6470] hidden sm:inline truncate">
                {activeStore?.name || 'Store'}
              </span>
              <span className="text-[#D1D5DB] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#111315] truncate">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeStore && (
              <Link
                to={`/store/${activeStore.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111315] border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] transition-colors whitespace-nowrap shrink-0"
              >
                <span>View store</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#5C6470]" />
              </Link>
            )}
            <Link
              to="/dashboard/settings"
              className="flex items-center gap-2 text-xs font-medium text-[#3F4650] hover:text-[#111315] whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-[#111315] text-white flex items-center justify-center text-[11px] font-semibold">
                {(user?.displayName || user?.email || 'M').slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden md:inline max-w-[140px] truncate">
                {user?.displayName || user?.email}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
