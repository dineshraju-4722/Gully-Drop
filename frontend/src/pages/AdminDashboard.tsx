import React, { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import {
  AdminAnalyticsDto,
  AdminAuditLogDto,
  AdminDisputeDto,
  OrderDto,
  PlatformSettingDto,
  ProductDto,
  SupportTicketDto,
  UserDto,
  WalletDto,
  WalletLedgerDto,
} from '../types';
import {
  ShieldCheck,
  Users,
  Package,
  Scale,
  Wallet,
  Settings,
  FileSpreadsheet,
  Search,
  AlertTriangle,
  CheckCircle2,
  Ban,
  RotateCcw,
} from 'lucide-react';

type AdminTab = 'overview' | 'users' | 'catalog' | 'orders_finance' | 'disputes_tickets' | 'settings_audit';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [analytics, setAnalytics] = useState<AdminAnalyticsDto | null>(null);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [wallets, setWallets] = useState<WalletDto[]>([]);
  const [ledger, setLedger] = useState<WalletLedgerDto[]>([]);
  const [disputes, setDisputes] = useState<AdminDisputeDto[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDto[]>([]);
  const [settings, setSettings] = useState<PlatformSettingDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogDto[]>([]);

  const [userSearch, setUserSearch] = useState('');
  const [settingDrafts, setSettingDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ana, usr, prd, ord, wal, led, dis, tkt, stg, aud] = await Promise.all([
        apiClient.get<AdminAnalyticsDto>('/api/admin/analytics'),
        apiClient.get<UserDto[]>('/api/admin/users', { params: userSearch ? { q: userSearch } : {} }),
        apiClient.get<ProductDto[]>('/api/admin/products'),
        apiClient.get<OrderDto[]>('/api/admin/orders'),
        apiClient.get<WalletDto[]>('/api/admin/wallets'),
        apiClient.get<WalletLedgerDto[]>('/api/admin/ledger'),
        apiClient.get<AdminDisputeDto[]>('/api/admin/disputes'),
        apiClient.get<SupportTicketDto[]>('/api/admin/tickets'),
        apiClient.get<PlatformSettingDto[]>('/api/admin/settings'),
        apiClient.get<AdminAuditLogDto[]>('/api/admin/audit-logs'),
      ]);

      setAnalytics(ana.data);
      setUsers(Array.isArray(usr.data) ? usr.data : []);
      setProducts(Array.isArray(prd.data) ? prd.data : []);
      setOrders(Array.isArray(ord.data) ? ord.data : []);
      setWallets(Array.isArray(wal.data) ? wal.data : []);
      setLedger(Array.isArray(led.data) ? led.data : []);
      setDisputes(Array.isArray(dis.data) ? dis.data : []);
      setTickets(Array.isArray(tkt.data) ? tkt.data : []);
      const stgList = Array.isArray(stg.data) ? stg.data : [];
      setSettings(stgList);
      setSettingDrafts(Object.fromEntries(stgList.map((s) => [s.settingKey, s.settingValue])));
      setAuditLogs(Array.isArray(aud.data) ? aud.data : []);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Admin access required or backend unreachable.' });
    } finally {
      setLoading(false);
    }
  }, [userSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleSuspend = async (userId: number) => {
    const reason = window.prompt('Enter suspension reason (logged in audit trail):', 'Policy violation');
    if (!reason) return;
    await apiClient.post(`/api/admin/users/${userId}/suspend`, { reason });
    notify(`User #${userId} suspended cleanly.`);
    await loadAll();
  };

  const handleReactivate = async (userId: number) => {
    await apiClient.post(`/api/admin/users/${userId}/reactivate`);
    notify(`User #${userId} reactivated.`);
    await loadAll();
  };

  const handleApproveKyc = async (userId: number) => {
    await apiClient.post(`/api/admin/users/${userId}/kyc/approve`);
    notify(`KYC approved for User #${userId}.`);
    await loadAll();
  };

  const handleRejectKyc = async (userId: number) => {
    const reason = window.prompt('Enter KYC rejection reason:', 'Unclear document image');
    if (!reason) return;
    await apiClient.post(`/api/admin/users/${userId}/kyc/reject`, { reason });
    notify(`KYC rejected for User #${userId}.`);
    await loadAll();
  };

  const handleModerateProduct = async (productId: number, moderationStatus: 'APPROVED' | 'FLAGGED' | 'REMOVED') => {
    await apiClient.patch(`/api/admin/products/${productId}/moderation`, {
      moderationStatus,
      moderationNote: `Reviewed via Admin Governance -> ${moderationStatus}`,
    });
    notify(`Listing #${productId} updated to ${moderationStatus}.`);
    await loadAll();
  };

  const handleOpenDisputeFromOrder = async (orderId: number) => {
    await apiClient.post(`/api/admin/disputes/order/${orderId}`, {
      reason: 'Buyer Refund Request Escalation',
      description: 'Escalated from platform orders queue for dispute escrow adjudication.',
    });
    notify(`Opened dispute case for Order #${orderId}.`);
    setActiveTab('disputes_tickets');
    await loadAll();
  };

  const handleResolveDispute = async (disputeId: number, status: 'RESOLVED_REFUND' | 'RESOLVED_RELEASE' | 'REJECTED') => {
    const note = window.prompt('Enter resolution audit note:', `Resolved as ${status}`);
    if (!note) return;
    await apiClient.patch(`/api/admin/disputes/${disputeId}`, { status, resolutionNote: note });
    notify(`Dispute #${disputeId} resolved (${status}).`);
    await loadAll();
  };

  const handleResolveTicket = async (ticketId: number, status: 'IN_REVIEW' | 'RESOLVED' | 'CLOSED') => {
    await apiClient.patch(`/api/admin/tickets/${ticketId}`, {
      status,
      resolutionNote: `Status updated by Admin to ${status}`,
    });
    notify(`Ticket #${ticketId} marked ${status}.`);
    await loadAll();
  };

  const handleSaveSetting = async (key: string) => {
    await apiClient.put(`/api/admin/settings/${encodeURIComponent(key)}`, { value: settingDrafts[key] || '' });
    notify(`Platform setting "${key}" persisted.`);
    await loadAll();
  };

  const handleExportOrdersCsv = async () => {
    const res = await apiClient.get('/api/admin/orders/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gullydrop-platform-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Role-Guarded Platform Governance
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1F17] mt-1">
            GullyDrop Administration &amp; Operations
          </h1>
          <p className="text-sm text-[#4A5D54]">
            Manage KYC verification queues, account suspensions, catalog moderation, escrow ledger audits, and disputes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportOrdersCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8E4] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1F17] cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
          <span>Export Platform CSV</span>
        </button>
      </div>

      {/* KPI Summary Grid */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
            <div className="text-xs text-[#4A5D54]">Users / Pending KYC</div>
            <div className="font-mono text-2xl font-bold text-[#0E1F17] tabular-nums">
              {analytics.totalUsers} <span className="text-xs font-semibold text-amber-700">({analytics.pendingKycCount} KYC)</span>
            </div>
          </div>
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
            <div className="text-xs text-[#4A5D54]">Orders (Active / Completed)</div>
            <div className="font-mono text-2xl font-bold text-[#0E1F17] tabular-nums">
              {analytics.totalOrders}{' '}
              <span className="text-xs font-semibold text-emerald-700">
                ({analytics.activeOrders} / {analytics.completedOrders})
              </span>
            </div>
          </div>
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
            <div className="text-xs text-[#4A5D54]">Platform Locked Escrow</div>
            <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              ₹{Number(analytics.totalLockedEscrow).toFixed(2)}
            </div>
          </div>
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-4 space-y-1">
            <div className="text-xs text-[#4A5D54]">Open Disputes &amp; Tickets</div>
            <div className="font-mono text-2xl font-bold text-rose-700 tabular-nums">
              {analytics.openDisputesCount} / {analytics.openTicketsCount}
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8E4] pb-3">
        {(
          [
            { id: 'overview', label: 'Analytics Overview', icon: ShieldCheck },
            { id: 'users', label: `Users & KYC (${users.length})`, icon: Users },
            { id: 'catalog', label: `Moderation (${products.length})`, icon: Package },
            { id: 'orders_finance', label: `Orders & Escrow (${orders.length})`, icon: Wallet },
            { id: 'disputes_tickets', label: `Disputes & Tickets (${disputes.length + tickets.length})`, icon: Scale },
            { id: 'settings_audit', label: 'Config & Audit Log', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#0E1F17] border-[#0E1F17] text-white'
                  : 'bg-white border-[#E2E8E4] text-[#4A5D54] hover:text-[#0E1F17]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading && !analytics && <div className="text-sm text-[#4A5D54]">Loading governance console...</div>}

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Orders By State</h2>
            {Object.entries(analytics.ordersByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between text-xs py-1.5 border-b border-[#E2E8E4]/60">
                <span className="font-mono font-semibold text-[#0E1F17]">{status}</span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">{count}</span>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Recent Admin Audit Trail</h2>
            {analytics.recentAuditLogs.length === 0 ? (
              <p className="text-xs text-[#4A5D54]">No governance actions recorded yet.</p>
            ) : (
              analytics.recentAuditLogs.map((log) => (
                <div key={log.id} className="text-xs py-2 border-b border-[#E2E8E4]/60 flex justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-emerald-800">{log.actionType}</span> — {log.details}
                  </div>
                  <span className="font-mono text-[10px] text-[#4A5D54] shrink-0">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: USERS & KYC */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#4A5D54] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8E4] bg-white text-sm"
            />
          </div>

          <div className="bg-white border border-[#E2E8E4] rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFBF9] border-b border-[#E2E8E4] text-[#4A5D54]">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Roles</th>
                  <th className="p-4">KYC Status</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Governance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E4]/70">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4">
                      <div className="font-bold text-[#0E1F17]">{u.fullName}</div>
                      <div className="text-[#4A5D54]">{u.email}</div>
                    </td>
                    <td className="p-4 font-mono">{u.roles.join(', ')}</td>
                    <td className="p-4">
                      <span className="font-mono font-semibold px-2 py-0.5 rounded bg-slate-100">{u.kycStatus}</span>
                    </td>
                    <td className="p-4">
                      {u.isSuspended ? (
                        <span className="text-rose-700 font-bold">Suspended</span>
                      ) : (
                        <span className="text-emerald-700 font-semibold">Active</span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {u.kycStatus !== 'VERIFIED' && (
                        <button onClick={() => handleApproveKyc(u.id)} className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer">
                          Approve KYC
                        </button>
                      )}
                      {u.kycStatus === 'PENDING' && (
                        <button onClick={() => handleRejectKyc(u.id)} className="px-2.5 py-1 rounded bg-amber-100 text-amber-900 font-semibold cursor-pointer">
                          Reject KYC
                        </button>
                      )}
                      {!u.roles.includes('ADMIN') && (
                        u.isSuspended ? (
                          <button onClick={() => handleReactivate(u.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8E4] font-semibold cursor-pointer">
                            <RotateCcw className="w-3 h-3" /> Reactivate
                          </button>
                        ) : (
                          <button onClick={() => handleSuspend(u.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">
                            <Ban className="w-3 h-3" /> Suspend
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CATALOG MODERATION */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div key={p.id} className="bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-[#0E1F17]">#{p.id} • {p.category}</span>
                <span className="font-mono px-2 py-0.5 rounded bg-slate-100 font-semibold">{p.moderationStatus || 'APPROVED'}</span>
              </div>
              <div className="font-display font-bold text-base text-[#0E1F17]">{p.title}</div>
              <div className="text-xs text-[#4A5D54]">Merchant: {p.sellerName} • ₹{Number(p.price).toFixed(2)}</div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8E4]">
                <button onClick={() => handleModerateProduct(p.id, 'APPROVED')} className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer">
                  Approve
                </button>
                <button onClick={() => handleModerateProduct(p.id, 'FLAGGED')} className="px-2.5 py-1 rounded bg-amber-50 text-amber-800 text-xs font-semibold cursor-pointer">
                  Flag
                </button>
                <button onClick={() => handleModerateProduct(p.id, 'REMOVED')} className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: ORDERS & ESCROW */}
      {activeTab === 'orders_finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-[#0E1F17]">Orders &amp; Refund Signals</h2>
            {orders.map((o) => (
              <div key={o.id} className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-[#0E1F17]">
                    Order #{o.id} — {o.productTitle}{' '}
                    {o.refundRequested && <span className="text-rose-700">(REFUND REQUESTED)</span>}
                  </div>
                  <div className="text-[#4A5D54]">
                    {o.buyerName} → {o.sellerName} • {o.status} • ₹{Number(o.totalAmount).toFixed(2)}
                  </div>
                </div>
                {o.refundRequested && (
                  <button
                    type="button"
                    onClick={() => handleOpenDisputeFromOrder(o.id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer"
                  >
                    Open Dispute
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E2E8E4] rounded-2xl p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[#0E1F17]">Platform Wallets &amp; Ledger ({wallets.length})</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {wallets.map((w) => (
                <div key={w.id} className="flex justify-between text-xs p-2.5 rounded-lg bg-[#FAFBF9] border border-[#E2E8E4]">
                  <span className="font-mono">Wallet #{w.id} (User #{w.userId})</span>
                  <span className="font-mono font-bold text-[#0E1F17] tabular-nums">
                    Avail ₹{Number(w.availableBalance).toFixed(2)} / Lock ₹{Number(w.lockedEscrowBalance).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <h3 className="font-display font-bold text-sm text-[#0E1F17] pt-2 border-t border-[#E2E8E4]">Recent Ledger Entries</h3>
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-[11px] font-mono">
              {ledger.slice(0, 20).map((le) => (
                <div key={le.id} className="flex justify-between text-[#4A5D54]">
                  <span>{le.transactionType} {le.orderId ? `#${le.orderId}` : ''}</span>
                  <span className="text-[#0E1F17] font-bold">₹{Number(le.amount).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: DISPUTES & TICKETS */}
      {activeTab === 'disputes_tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Disputes &amp; Escrow Adjudication</h2>
            {disputes.length === 0 ? (
              <p className="text-xs text-[#4A5D54]">No disputes open.</p>
            ) : (
              disputes.map((d) => (
                <div key={d.id} className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-[#0E1F17]">
                    <span>Dispute #{d.id} (Order #{d.orderId})</span>
                    <span className="font-mono text-emerald-700">{d.status}</span>
                  </div>
                  <div className="font-semibold">{d.reason}</div>
                  <p className="text-[#4A5D54]">{d.description}</p>
                  {['OPEN', 'UNDER_REVIEW'].includes(d.status) && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button onClick={() => handleResolveDispute(d.id, 'RESOLVED_REFUND')} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">
                        Refund Buyer Escrow
                      </button>
                      <button onClick={() => handleResolveDispute(d.id, 'RESOLVED_RELEASE')} className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer">
                        Close Without Refund
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Support Tickets Queue</h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#4A5D54]">No support tickets raised yet.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-[#0E1F17]">
                    <span>Ticket #{t.id} — {t.subject}</span>
                    <span className="font-mono">{t.status}</span>
                  </div>
                  <p className="text-[#4A5D54]">{t.description}</p>
                  <div className="flex gap-2">
                    <button onClick={() => handleResolveTicket(t.id, 'IN_REVIEW')} className="px-2.5 py-1 rounded border border-[#E2E8E4] font-semibold cursor-pointer">
                      Mark Reviewing
                    </button>
                    <button onClick={() => handleResolveTicket(t.id, 'RESOLVED')} className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer">
                      Resolve Ticket
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: SETTINGS & AUDIT LOG */}
      {activeTab === 'settings_audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1F17]">Platform Governance Parameters</h2>
            {settings.map((s) => (
              <div key={s.settingKey} className="space-y-1.5 border-b border-[#E2E8E4]/70 pb-3">
                <div className="font-mono text-xs font-bold text-[#0E1F17]">{s.settingKey}</div>
                {s.description && <div className="text-[11px] text-[#4A5D54]">{s.description}</div>}
                <div className="flex gap-2">
                  <input
                    value={settingDrafts[s.settingKey] || ''}
                    onChange={(e) => setSettingDrafts((prev) => ({ ...prev, [s.settingKey]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2E8E4] font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveSetting(s.settingKey)}
                    className="px-3 py-1.5 rounded-lg bg-[#0E1F17] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0E1F17] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-emerald-700" />
              <span>Immutable Admin Audit Log</span>
            </h2>
            <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-[#FAFBF9] border border-[#E2E8E4] flex justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-emerald-800">{log.actionType}</span> by{' '}
                    <strong>{log.adminName}</strong>: {log.details}
                  </div>
                  <span className="font-mono text-[10px] text-[#4A5D54] shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
