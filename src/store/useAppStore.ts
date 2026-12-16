import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Discount } from '../types/commerce';

interface StoreCartState {
  items: CartItem[];
  discount: Discount | null;
}

interface AppStore {
  activeStoreId: string | null;
  setActiveStoreId: (id: string | null) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  carts: Record<string, StoreCartState>;
  addToCart: (storeSlug: string, item: Omit<CartItem, 'key'>) => void;
  updateCartQty: (storeSlug: string, key: string, quantity: number) => void;
  removeFromCart: (storeSlug: string, key: string) => void;
  applyDiscount: (storeSlug: string, discount: Discount | null) => void;
  clearCart: (storeSlug: string) => void;
}

const emptyCart = (): StoreCartState => ({ items: [], discount: null });

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      activeStoreId: null,
      setActiveStoreId: (id) => set({ activeStoreId: id }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      carts: {},
      addToCart: (storeSlug, item) =>
        set((state) => {
          const current = state.carts[storeSlug] || emptyCart();
          const key = `${item.productId}__${item.size}__${item.color}`;
          const existing = current.items.find((i) => i.key === key);
          const nextItems = existing
            ? current.items.map((i) =>
                i.key === key ? { ...i, quantity: Math.min(99, i.quantity + item.quantity) } : i,
              )
            : [...current.items, { ...item, key, quantity: Math.max(1, item.quantity) }];
          return {
            carts: {
              ...state.carts,
              [storeSlug]: { ...current, items: nextItems },
            },
          };
        }),
      updateCartQty: (storeSlug, key, quantity) =>
        set((state) => {
          const current = state.carts[storeSlug] || emptyCart();
          const nextItems =
            quantity <= 0
              ? current.items.filter((i) => i.key !== key)
              : current.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(99, quantity) } : i));
          return {
            carts: {
              ...state.carts,
              [storeSlug]: { ...current, items: nextItems },
            },
          };
        }),
      removeFromCart: (storeSlug, key) =>
        set((state) => {
          const current = state.carts[storeSlug] || emptyCart();
          return {
            carts: {
              ...state.carts,
              [storeSlug]: { ...current, items: current.items.filter((i) => i.key !== key) },
            },
          };
        }),
      applyDiscount: (storeSlug, discount) =>
        set((state) => {
          const current = state.carts[storeSlug] || emptyCart();
          return {
            carts: {
              ...state.carts,
              [storeSlug]: { ...current, discount },
            },
          };
        }),
      clearCart: (storeSlug) =>
        set((state) => ({
          carts: {
            ...state.carts,
            [storeSlug]: emptyCart(),
          },
        })),
    }),
    {
      name: 'kestrel-commerce-state-v1',
      partialize: (state) => ({
        activeStoreId: state.activeStoreId,
        carts: state.carts,
      }),
    },
  ),
);

export function calculateCartTotals(
  items: CartItem[],
  discount: Discount | null,
  shippingCost: number,
  taxRate = 0,
): { subtotal: number; discountAmount: number; shipping: number; tax: number; total: number } {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  let discountAmount = 0;
  let shipping = items.length > 0 ? shippingCost : 0;

  if (discount && discount.active && subtotal >= (discount.minOrderAmount || 0)) {
    if (discount.type === 'percentage') {
      discountAmount = Math.min(subtotal, (subtotal * discount.value) / 100);
    } else if (discount.type === 'fixed') {
      discountAmount = Math.min(subtotal, discount.value);
    } else if (discount.type === 'free_shipping') {
      shipping = 0;
    }
  }
  const taxable = Math.max(0, subtotal - discountAmount);
  const tax = taxRate > 0 ? (taxable * taxRate) / 100 : 0;
  const total = Math.max(0, taxable + shipping + tax);
  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    shipping: Number(shipping.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
}
