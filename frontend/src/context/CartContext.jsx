import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../hooks/useAuth';
const CartContext = createContext(undefined);
export const CartProvider = ({ children }) => {
    const { user, token } = useAuth();
    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(false);
    const refreshCart = useCallback(async () => {
        if (!token || !user) {
            setCart(null);
            return;
        }
        try {
            setLoading(true);
            const res = await apiClient.get('/api/cart');
            setCart(res.data);
        }
        catch {
            // Keep non-fatal fallback if offline
        }
        finally {
            setLoading(false);
        }
    }, [token, user]);
    useEffect(() => {
        refreshCart();
    }, [refreshCart]);
    const addToCart = async (productId, quantity = 1) => {
        const res = await apiClient.post('/api/cart/items', { productId, quantity });
        setCart(res.data);
    };
    const updateQuantity = async (productId, quantity) => {
        const res = await apiClient.put(`/api/cart/items/${productId}`, { quantity });
        setCart(res.data);
    };
    const removeFromCart = async (productId) => {
        const res = await apiClient.delete(`/api/cart/items/${productId}`);
        setCart(res.data);
    };
    const clearCart = async () => {
        const res = await apiClient.delete('/api/cart');
        setCart(res.data);
    };
    return (<CartContext.Provider value={{
            cart,
            loading,
            refreshCart,
            addToCart,
            updateQuantity,
            removeFromCart,
            clearCart,
            itemCount: cart?.totalItemCount ?? 0,
        }}>
      {children}
    </CartContext.Provider>);
};
export const useCart = () => {
    const ctx = useContext(CartContext);
    if (!ctx) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return ctx;
};
