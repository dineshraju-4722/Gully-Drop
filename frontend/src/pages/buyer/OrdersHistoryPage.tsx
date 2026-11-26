import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { OrderDto, SupportTicketDto } from '../../types';
import { MainLayout } from '../../layouts/MainLayout';
import { Package, MapPin, ArrowRight, LifeBuoy, Plus } from 'lucide-react';

export const OrdersHistoryPage: React.FC = () => {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDto[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED'>('ALL');
  const [loading, setLoading] = useState(true);

  const [showTicketForm, setShowTicketForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('DELIVERY_DELAY');
  const [description, setDescription] = useState('');
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [ordRes, tktRes] = await Promise.all([
        apiClient.get<OrderDto[]>('/api/orders/buyer'),
        apiClient.get<SupportTicketDto[]>('/api/support/tickets').catch(() => ({ data: [] })),
      ]);
      const sorted = (Array.isArray(ordRes.data) ? ordRes.data : []).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setOrders(sorted);
      setTickets(Array.isArray(tktRes.data) ? tktRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTicket(true);
    try {
      await apiClient.post('/api/support/tickets', {
        orderId: ticketOrderId ? Number(ticketOrderId) : null,
        category,
        subject,
        description,
      });
      setSubject('');
      setDescription('');
      setTicketOrderId('');
      setShowTicketForm(false);
      await loadOrders();
    } finally {
      setSavingTicket(false);
    }
  };

  const filtered = orders.filter((o) => {
    if (filter === 'ACTIVE') return ['CREATED', 'MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status);
    if (filter === 'DELIVERED') return ['DELIVERED', 'COMPLETED'].includes(o.status);
    if (filter === 'CANCELLED') return o.status === 'CANCELLED';
    return true;
  });

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0E1F17]">
              Order History &amp; Support
            </h1>
            <p className="text-sm text-[#4A5D54]">
              Inspect parcel timelines, download escrow receipts, submit ratings, or manage customer support tickets.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowTicketForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8E4] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1F17] cursor-pointer"
          >
            <LifeBuoy className="w-4 h-4 text-emerald-700" />
            <span>{showTicketForm ? 'Close Support Form' : 'Open Support Ticket'}</span>
          </button>
        </div>

        {showTicketForm && (
          <form onSubmit={handleSubmitTicket} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0E1F17]">Create Customer Support Ticket</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                minLength={4}
                placeholder="Subject (e.g., Delayed doorstep handoff)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm bg-white"
              >
                <option value="DELIVERY_DELAY">Delivery Delay</option>
                <option value="ESCROW_BILLING">Escrow &amp; Billing</option>
                <option value="ITEM_QUALITY">Item Quality</option>
                <option value="GENERAL_HELP">General Help</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="number"
                placeholder="Order ID (optional)"
                value={ticketOrderId}
                onChange={(e) => setTicketOrderId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
              />
              <input
                type="text"
                required
                minLength={10}
                placeholder="Describe what happened cleanly (at least 10 characters)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingTicket}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingTicket ? 'Submitting...' : 'Submit Ticket'}</span>
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          {(['ALL', 'ACTIVE', 'DELIVERED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                filter === tab
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-white border-[#E2E8E4] text-[#4A5D54]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-sm text-[#4A5D54]">Loading orders...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-10 text-center space-y-3">
            <Package className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-[#0E1F17]">No orders under this filter</div>
            <Link to="/marketplace" className="inline-block px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold">
              Shop Local Storefronts
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => (
              <div key={order.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0E1F17]">Order #{order.id}</span>
                    {order.orderGroupId && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {order.orderGroupId}
                      </span>
                    )}
                    <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                      {order.status}
                    </span>
                    {order.refundRequested && (
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                        Refund Requested
                      </span>
                    )}
                  </div>
                  <div className="font-display font-bold text-base text-[#0E1F17]">
                    {order.productTitle} (×{order.quantity ?? 1})
                  </div>
                  <div className="text-xs text-[#4A5D54]">
                    Merchant: {order.sellerName} • Drop: {order.dropAddress}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right mr-2">
                    <div className="font-mono text-base font-bold text-[#0E1F17] tabular-nums">
                      ₹{Number(order.totalAmount).toFixed(2)}
                    </div>
                    <div className="text-[11px] text-[#4A5D54]">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  {['MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(order.status) && (
                    <Link
                      to={`/tracking/${order.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Track Live</span>
                    </Link>
                  )}
                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E1F17] text-white text-xs font-semibold"
                  >
                    <span>Manage Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {tickets.length > 0 && (
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">My Support Tickets</h2>
            <div className="divide-y divide-[#E2E8E4]">
              {tickets.map((t) => (
                <div key={t.id} className="py-3 first:pt-0 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-bold text-[#0E1F17]">{t.subject}</span>
                    {t.orderId && <span className="ml-2 font-mono text-xs text-[#4A5D54]">(Order #{t.orderId})</span>}
                    <p className="text-xs text-[#4A5D54] mt-0.5">{t.description}</p>
                  </div>
                  <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};
