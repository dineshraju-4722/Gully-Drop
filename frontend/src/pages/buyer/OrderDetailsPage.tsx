import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { OrderDto, OrderReceiptDto, ReviewDto, ReviewType } from '../../types';
import { useWallet } from '../../context/WalletContext';
import { MainLayout } from '../../layouts/MainLayout';
import { resolveMediaUrl } from '../../components/CatalogVisual';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import {
  KeyRound,
  Download,
  RotateCcw,
  Star,
  MapPin,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';

const STATUS_TIMELINE = ['CREATED', 'MATCHED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED'];

export const OrderDetailsPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { refreshWallet } = useWallet();

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [receipt, setReceipt] = useState<OrderReceiptDto | null>(null);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [otp, setOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [cancelReason, setCancelReason] = useState('');
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [reviewType, setReviewType] = useState<ReviewType>('PRODUCT');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadOrderData = async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const [ordRes, recRes, revRes] = await Promise.all([
        apiClient.get<OrderDto>(`/api/orders/${orderId}`),
        apiClient.get<OrderReceiptDto>(`/api/orders/${orderId}/receipt`),
        apiClient.get<ReviewDto[]>(`/api/reviews/order/${orderId}`).catch(() => ({ data: [] })),
      ]);
      setOrder(ordRes.data);
      setReceipt(recRes.data);
      setReviews(Array.isArray(revRes.data) ? revRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrderData();
  }, [orderId]);

  const handleRevealOtp = async () => {
    if (!order) return;
    try {
      const res = await apiClient.get<{ otp: string }>(`/api/deliveries/${order.id}/delivery-otp`);
      setOtp(res.data.otp);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'OTP unavailable right now.' });
    }
  };

  const executeCancelOrder = async () => {
    if (!order) return;
    try {
      await apiClient.post(`/api/orders/${order.id}/cancel`, { reason: cancelReason });
      setMessage({ type: 'success', text: 'Order cancelled and escrow unlocked back to wallet.' });
      await Promise.all([loadOrderData(), refreshWallet()]);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Unable to cancel order.' });
    }
  };

  const handleCancelOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmCancelOpen(true);
  };

  const handleRequestRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    try {
      await apiClient.post(`/api/orders/${order.id}/refund-request`, { reason: refundReason });
      setMessage({ type: 'success', text: 'Refund request submitted and linked to a support ticket.' });
      setRefundReason('');
      await loadOrderData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Unable to submit refund request.' });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    try {
      await apiClient.post('/api/reviews', {
        orderId: order.id,
        reviewType,
        rating,
        comment,
      });
      setMessage({ type: 'success', text: `${reviewType} rating submitted.` });
      setComment('');
      await loadOrderData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Unable to submit rating.' });
    }
  };

  const handleDownloadReceipt = () => {
    if (!receipt) return;
    const lines = [
      `GULLYDROP ESCROW RECEIPT`,
      `Receipt #: ${receipt.receiptNumber}`,
      `Order ID: #${receipt.orderId}${receipt.orderGroupId ? ` (Group: ${receipt.orderGroupId})` : ''}`,
      `Status: ${receipt.status}`,
      `Product: ${receipt.productTitle} x${receipt.quantity}`,
      `Buyer: ${receipt.buyerName}`,
      `Merchant: ${receipt.sellerName}`,
      `Commuter: ${receipt.commuterName}`,
      `Pickup Address: ${receipt.pickupAddress}`,
      `Drop Address: ${receipt.dropAddress}`,
      `Item Amount: INR ${Number(receipt.itemAmount).toFixed(2)}`,
      `Delivery Fee: INR ${Number(receipt.deliveryFee).toFixed(2)}`,
      `Total Charged: INR ${Number(receipt.totalAmount).toFixed(2)}`,
      `Created At: ${receipt.createdAt}`,
      ``,
      `LEDGER AUDIT ENTRIES:`,
      ...receipt.ledgerEntries.map(
        (le) => `- [${le.transactionType}] INR ${Number(le.amount).toFixed(2)} | ${le.referenceNote || ''} (${le.createdAt})`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.receiptNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeIdx = order ? STATUS_TIMELINE.indexOf(order.status) : -1;

  return (
    <MainLayout>
      {loading ? (
        <div className="text-sm text-[#4A5D54]">Loading order details...</div>
      ) : !order ? (
        <div className="text-sm text-rose-700">Order not found.</div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Breadcrumbs items={[{ label: 'Orders', to: '/orders' }, { label: `Order #${order.id}` }]} />
              <h1 className="font-display text-2xl font-bold text-[#0E1F17]">
                Order #{order.id} — {order.productTitle}
              </h1>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {['MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(order.status) && (
                <Link
                  to={`/tracking/${order.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Open Live Tracking</span>
                </Link>
              )}
              {receipt && (
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8E4] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1F17] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Download Receipt ({receipt.receiptNumber})</span>
                </button>
              )}
            </div>
          </div>

          {message && (
            <div
              className={`p-3.5 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                message.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{message.text}</span>
            </div>
          )}

          {/* Status Timeline */}
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0E1F17]">Delivery Status Timeline</h2>
            {order.status === 'CANCELLED' ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                Cancelled {order.cancellationReason ? `— Reason: ${order.cancellationReason}` : '(Escrow refunded to available wallet balance)'}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                {STATUS_TIMELINE.map((st, idx) => {
                  const done = activeIdx >= idx;
                  return (
                    <div
                      key={st}
                      className={`p-3 rounded-xl border text-center ${
                        done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                          : 'bg-[#FAFBF9] border-[#E2E8E4] text-slate-400'
                      }`}
                    >
                      <div className="font-mono text-[10px]">{st}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* OTP, Proofs & Receipt Details */}
            <div className="lg:col-span-6 space-y-5">
              {['CREATED', 'MATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(order.status) && (
                <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-display font-bold text-base text-[#0E1F17]">
                      <KeyRound className="w-4 h-4 text-emerald-700" />
                      <span>Doorstep 6-Digit Delivery OTP</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRevealOtp}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Reveal OTP
                    </button>
                  </div>
                  <p className="text-xs text-[#4A5D54]">
                    Share this secret 6-digit code with the commuter only after physically inspecting your order at drop-off.
                  </p>
                  {otp && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-mono text-2xl font-bold text-emerald-900 tracking-[0.25em] text-center">
                      {otp}
                    </div>
                  )}
                </div>
              )}

              {receipt && (
                <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                  <div className="flex items-center gap-2 font-display font-bold text-base text-[#0E1F17]">
                    <FileText className="w-4 h-4 text-emerald-700" />
                    <span>Receipt &amp; Escrow Breakdown</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-[#4A5D54]">
                    <div className="flex justify-between">
                      <span>Receipt Reference</span>
                      <span className="font-mono text-[#0E1F17] font-semibold">{receipt.receiptNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Item Subtotal (×{receipt.quantity})</span>
                      <span className="font-mono text-[#0E1F17] tabular-nums">₹{Number(receipt.itemAmount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Commuter Delivery Bounty</span>
                      <span className="font-mono text-[#0E1F17] tabular-nums">₹{Number(receipt.deliveryFee).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E2E8E4] font-bold text-sm text-[#0E1F17]">
                      <span>Total Escrow Amount</span>
                      <span className="font-mono text-emerald-700 tabular-nums">₹{Number(receipt.totalAmount).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              {(order.pickupPhotoUrl || order.deliveryPhotoUrl) && (
                <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                  <h2 className="font-display font-bold text-base text-[#0E1F17]">Handoff Proof Photos</h2>
                  <div className="grid grid-cols-2 gap-3">
                    {order.pickupPhotoUrl && (
                      <div>
                        <div className="text-[11px] font-semibold text-[#4A5D54] mb-1">Store Pickup Proof</div>
                        <img
                          src={resolveMediaUrl(order.pickupPhotoUrl) || ''}
                          alt="Pickup Proof"
                          className="h-32 w-full object-cover rounded-xl border border-[#E2E8E4]"
                        />
                      </div>
                    )}
                    {order.deliveryPhotoUrl && (
                      <div>
                        <div className="text-[11px] font-semibold text-[#4A5D54] mb-1">Doorstep Delivery Proof</div>
                        <img
                          src={resolveMediaUrl(order.deliveryPhotoUrl) || ''}
                          alt="Delivery Proof"
                          className="h-32 w-full object-cover rounded-xl border border-[#E2E8E4]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Cancellation, Refund Request & Ratings */}
            <div className="lg:col-span-6 space-y-5">
              {['CREATED', 'MATCHED'].includes(order.status) && (
                <form onSubmit={handleCancelOrder} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                  <h2 className="font-display font-bold text-base text-[#0E1F17] flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-rose-600" />
                    <span>Cancel Order &amp; Unlock Escrow</span>
                  </h2>
                  <input
                    type="text"
                    placeholder="Reason for cancellation (optional)"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Cancel &amp; Refund Immediately
                  </button>
                </form>
              )}

              {['PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED'].includes(order.status) && !order.refundRequested && (
                <form onSubmit={handleRequestRefund} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
                  <h2 className="font-display font-bold text-base text-[#0E1F17]">Request Refund Review</h2>
                  <textarea
                    rows={2}
                    required
                    minLength={5}
                    placeholder="Explain parcel condition or delivery dispute..."
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-semibold cursor-pointer"
                  >
                    Submit Refund Dispute
                  </button>
                </form>
              )}

              {['DELIVERED', 'COMPLETED'].includes(order.status) && (
                <form onSubmit={handleSubmitReview} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-base text-[#0E1F17] flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span>Rate Product, Seller &amp; Delivery</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={reviewType}
                      onChange={(e) => setReviewType(e.target.value as ReviewType)}
                      className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-xs bg-white"
                    >
                      <option value="PRODUCT">Product Quality</option>
                      <option value="SELLER">Seller Experience</option>
                      {order.commuterId && <option value="DELIVERY">Commuter Delivery</option>}
                    </select>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="px-3 py-2 rounded-lg border border-[#E2E8E4] text-xs bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Star{r > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Share helpful neighborhood feedback..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Submit Rating
                  </button>

                  {reviews.length > 0 && (
                    <div className="pt-3 border-t border-[#E2E8E4] space-y-2">
                      <div className="text-xs font-bold text-[#0E1F17]">Submitted Ratings</div>
                      {reviews.map((r) => (
                        <div key={r.id} className="text-xs text-[#4A5D54] flex justify-between">
                          <span>
                            <strong>{r.reviewType}</strong>: {r.comment || 'No comment'}
                          </span>
                          <span className="font-mono font-bold text-amber-600">{r.rating}/5 ★</span>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
          <ConfirmModal
            isOpen={confirmCancelOpen}
            title={`Cancel Order #${order.id}?`}
            description="Cancelling returns locked escrow immediately to your available wallet balance and releases reserved inventory."
            confirmLabel="Confirm Cancellation"
            destructive
            onCancel={() => setConfirmCancelOpen(false)}
            onConfirm={() => {
              setConfirmCancelOpen(false);
              executeCancelOrder();
            }}
          />
        </div>
      )}
    </MainLayout>
  );
};
