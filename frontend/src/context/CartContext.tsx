import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { CartSummaryDto } from '../types';
import { useAuth } from '../hooks/useAuth';

interface CartContextValue {
  cart: CartSummaryDto | null;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  itemCount: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const [cart, setCart] = useState<CartSummaryDto | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!token || !user) {
      setCart(null);
      return;
    }
    try {
      setLoading(true);
      const res = await apiClient.get<CartSummaryDto>('/api/cart');
      setCart(res.data);
    } catch {
      // Keep non-fatal fallback if offline
    } finally {
      setLoading(false);
    }
  }, [token, user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId: number, quantity = 1) => {
    const res = await apiClient.post<CartSummaryDto>('/api/cart/items', { productId, quantity });
    setCart(res.data);
  };

  const updateQuantity = async (productId: number, quantity: number) => {
    const res = await apiClient.put<CartSummaryDto>(`/api/cart/items/${productId}`, { quantity });
    setCart(res.data);
  };

  const removeFromCart = async (productId: number) => {
    const res = await apiClient.delete<CartSummaryDto>(`/api/cart/items/${productId}`);
    setCart(res.data);
  };

  const clearCart = async () => {
    const res = await apiClient.delete<CartSummaryDto>('/api/cart');
    setCart(res.data);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        itemCount: cart?.totalItemCount ?? 0,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextValue => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
};
