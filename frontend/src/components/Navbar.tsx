import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../context/WalletContext';
import { useCart } from '../context/CartContext';
import { wsService } from '../services/websocketService';
import { Role } from '../types';
import { apiClient } from '../api/client';
import {
  Wallet as WalletIcon,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  Plus,
  ShoppingBag,
  Store,
  Navigation,
  User as UserIcon,
  ShoppingCart,
  Heart,
  Package,
  Bell,
} from 'lucide-react';

interface NavbarProps {
  onOpenWallet: () => void;
  onOpenKyc: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenWallet, onOpenKyc }) => {
  const { user, activeRole, switchRole, logout, refreshUser } = useAuth();
  const { wallet } = useWallet();
  const { itemCount } = useCart();
  const [addingRole, setAddingRole] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    apiClient
      .get<{ unreadCount: number }>('/api/notifications/unread-count')
      .then((res) => setUnreadCount(res.data?.unreadCount ?? 0))
      .catch(() => {});

    const unsub = wsService.subscribe(`/topic/notifications/${user.id}`, () => {
      setUnreadCount((c) => c + 1);
    });
    return () => unsub();
  }, [user?.id]);

  const baseRoles: Role[] = ['BUYER', 'SELLER', 'COMMUTER'];
  const availableRoles: Role[] = user?.roles.includes('ADMIN') ? [...baseRoles, 'ADMIN'] : baseRoles;

  const handleAddRole = async (roleToAdd: Role) => {
    try {
      setAddingRole(true);
      await apiClient.post('/api/users/roles', { role: roleToAdd });
      await refreshUser();
      switchRole(roleToAdd);
    } catch (err) {
      console.error('Failed to add role:', err);
    } finally {
      setAddingRole(false);
    }
  };

  const getRoleLabel = (role: Role) => {
    switch (role) {
      case 'BUYER':
        return 'Buy Local';
      case 'COMMUTER':
        return 'Deliver & Earn';
      case 'SELLER':
        return 'My Shop';
      case 'ADMIN':
        return 'Admin';
      default:
        return role;
    }
  };

  const getRoleIcon = (role: Role) => {
    switch (role) {
      case 'BUYER':
        return <ShoppingBag className="w-3.5 h-3.5" />;
      case 'SELLER':
        return <Store className="w-3.5 h-3.5" />;
      case 'COMMUTER':
        return <Navigation className="w-3.5 h-3.5" />;
      default:
        return <UserIcon className="w-3.5 h-3.5" />;
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white font-display font-bold text-lg flex items-center justify-center shadow-xs">
            GD
          </div>
          <div>
            <div className="text-base font-display font-bold text-slate-900 tracking-tight leading-none">
              GullyDrop
            </div>
            <div className="text-[11px] font-medium text-emerald-700 mt-0.5">
              Neighborhood deliveries on daily routes
            </div>
          </div>
        </Link>

        {/* Center: Role Switcher */}
        {user && (
          <div className="flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200">
            {availableRoles.map((role) => {
              const hasRole = user.roles.includes(role);
              const isActive = activeRole === role;

              if (hasRole) {
                return (
                  <button
                    key={role}
                    onClick={() => switchRole(role)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-emerald-800 shadow-sm shadow-slate-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    {getRoleIcon(role)}
                    <span>{getRoleLabel(role)}</span>
                  </button>
                );
              } else {
                return (
                  <button
                    key={role}
                    disabled={addingRole}
                    onClick={() => handleAddRole(role)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                    title={`Add ${role} persona to account`}
                  >
                    <Plus className="w-3 h-3" />
                    <span>+{getRoleLabel(role)}</span>
                  </button>
                );
              }
            })}
          </div>
        )}

        {/* Right action pills: Quick Buyer Links, KYC, Wallet, User & Logout */}
        <div className="flex items-center gap-2">
          {user && (
            <>
              <Link
                to="/marketplace"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title="Browse Marketplace"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden xl:inline">Shop</span>
              </Link>
              <Link
                to="/wishlist"
                className="hidden md:inline-flex items-center p-1.5 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                title="Wishlist"
                aria-label="Wishlist"
              >
                <Heart className="w-4 h-4" />
              </Link>
              <Link
                to="/orders"
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title="My Orders"
              >
                <Package className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden xl:inline">Orders</span>
              </Link>
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                title="Shopping Cart"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{itemCount}</span>
              </Link>
              <Link
                to="/notifications"
                className="relative inline-flex items-center p-1.5 rounded-xl text-slate-600 hover:text-emerald-700 hover:bg-emerald-50"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* KYC status pill */}
              <button
                onClick={onOpenKyc}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  user.kycStatus === 'VERIFIED'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                    : user.kycStatus === 'PENDING'
                    ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                    : 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                }`}
                title="Click to view KYC / Verify"
              >
                {user.kycStatus === 'VERIFIED' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified Neighbor</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    <span>Verify ID</span>
                  </>
                )}
              </button>

              {/* Wallet pill */}
              <button
                onClick={onOpenWallet}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-all cursor-pointer"
                title="Open GullyDrop Wallet"
              >
                <WalletIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span>₹{wallet?.availableBalance != null ? Number(wallet.availableBalance).toFixed(2) : '0.00'}</span>
              </button>

              {/* User menu / Profile / Logout */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <Link
                  to="/profile"
                  className="text-xs font-semibold text-slate-700 hover:text-emerald-700 hidden md:inline"
                  title="Profile & Settings"
                >
                  {user.fullName.split(' ')[0]}
                </Link>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
