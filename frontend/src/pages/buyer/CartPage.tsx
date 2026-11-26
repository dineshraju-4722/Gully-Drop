import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { MainLayout } from '../../layouts/MainLayout';
import { CatalogVisual } from '../../components/CatalogVisual';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { ShoppingCart, Trash2, ArrowRight, Store, AlertTriangle } from 'lucide-react';

export const CartPage: React.FC = () => {
  const { cart, loading, updateQuantity, removeFromCart, clearCart } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <MainLayout>
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: 'Marketplace', to: '/marketplace' }, { label: 'Shopping Cart' }]} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0E1F17]">
              Shopping Cart ({cart?.totalItemCount ?? 0} items)
            </h1>
          </div>

          {cart && cart.items.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-xl border border-[#E2E8E4] text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>

        {loading && !cart ? (
          <div className="text-sm text-[#4A5D54]">Loading cart...</div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-12 text-center space-y-3">
            <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-[#0E1F17]">Your cart is empty</div>
            <p className="text-xs text-[#4A5D54]">
              Add products across one or multiple local storefronts to bundle your corridor checkout.
            </p>
            <Link
              to="/marketplace"
              className="inline-block px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              {cart.warnings.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1 text-xs text-amber-950">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700" /> Inventory Alerts
                  </div>
                  {cart.warnings.map((w) => (
                    <div key={w}>{w}</div>
                  ))}
                </div>
              )}

              {cart.sellerGroups.map((group) => (
                <div key={group.sellerId} className="bg-white border border-[#E2E8E4] rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#FAFBF9] border-b border-[#E2E8E4] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Store className="w-4 h-4 text-emerald-700" />
                      <Link to={`/stores/${group.sellerId}`} className="font-display font-bold text-sm text-[#0E1F17] hover:underline">
                        {group.sellerName}
                      </Link>
                    </div>
                    <span className="text-xs text-[#4A5D54]">{group.pickupAddress}</span>
                  </div>

                  <div className="divide-y divide-[#E2E8E4]/70">
                    {group.items.map((item) => (
                      <div key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <Link to={`/products/${item.productId}`} className="shrink-0 rounded-xl overflow-hidden border border-[#E2E8E4]">
                            <CatalogVisual
                              title={item.title}
                              category={item.category}
                              imageUrl={item.imageUrl}
                              className="w-16 h-16"
                            />
                          </Link>
                          <div className="space-y-1">
                            <Link to={`/products/${item.productId}`} className="font-display font-bold text-sm text-[#0E1F17] hover:text-emerald-800">
                              {item.title}
                            </Link>
                            <div className="text-xs text-[#4A5D54] font-mono">
                              ₹{Number(item.unitPrice).toFixed(2)} each • {item.packageTier}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4">
                          <div className="flex items-center border border-[#E2E8E4] rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="px-2.5 py-1 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-3 py-1 font-mono text-xs font-semibold tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              className="px-2.5 py-1 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <div className="font-mono text-sm font-bold text-[#0E1F17] w-20 text-right tabular-nums">
                            ₹{Number(item.lineTotal).toFixed(2)}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId)}
                            aria-label="Remove item"
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <aside className="lg:col-span-4 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0E1F17]">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#4A5D54]">
                  <span>Storefront Pickups</span>
                  <span className="font-mono font-semibold text-[#0E1F17] tabular-nums">{cart.sellerGroups.length}</span>
                </div>
                <div className="flex justify-between text-[#4A5D54]">
                  <span>Item Subtotal</span>
                  <span className="font-mono font-semibold text-[#0E1F17] tabular-nums">
                    ₹{Number(cart.totalItemAmount).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-[#4A5D54]">
                  <span>Commuter Delivery Bounties</span>
                  <span className="text-xs italic">Calculated at checkout</span>
                </div>
              </div>
              <Link
                to="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmClear}
        title="Clear Shopping Cart?"
        description="This removes all staged items across your storefront groups."
        confirmLabel="Clear All Items"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          clearCart();
        }}
      />
    </MainLayout>
  );
};
