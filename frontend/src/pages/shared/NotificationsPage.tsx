import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { NotificationDto } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { wsService } from '../../services/websocketService';
import { MainLayout } from '../../layouts/MainLayout';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<NotificationDto[]>('/api/notifications');
      setItems(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    if (!user) return;
    const unsub = wsService.subscribe(`/topic/notifications/${user.id}`, (msg) => {
      try {
        const next: NotificationDto = JSON.parse(msg.body);
        setItems((prev) => [next, ...prev]);
      } catch {
        // Ignore malformed frame
      }
    });
    return () => unsub();
  }, [user?.id]);

  const handleMarkRead = async (id: number) => {
    const res = await apiClient.patch<NotificationDto>(`/api/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? res.data : n)));
  };

  const handleMarkAllRead = async () => {
    await apiClient.patch('/api/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const visible = unreadOnly ? items.filter((n) => !n.isRead) : items;

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <Breadcrumbs items={[{ label: 'Workspace', to: '/dashboard' }, { label: 'Notifications' }]} />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Notification Center</h1>
            <p className="text-sm text-[#4A5D54]">
              Real-time order state changes, escrow releases, KYC reviews, and support ticket updates.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setUnreadOnly((v) => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                unreadOnly ? 'bg-[#0E1F17] text-white border-[#0E1F17]' : 'bg-white border-[#E2E8E4] text-[#0E1F17]'
              }`}
            >
              {unreadOnly ? 'Showing Unread' : 'Unread Only'}
            </button>
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-sm text-[#4A5D54]">Loading notifications...</div>
        ) : visible.length === 0 ? (
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-12 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-[#0E1F17]">All caught up</div>
            <p className="text-xs text-[#4A5D54]">No notifications match this view.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.isRead ? 'bg-white border-[#E2E8E4]' : 'bg-emerald-50/50 border-emerald-300'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {n.type}
                    </span>
                    <span className="text-[11px] text-[#4A5D54]">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="font-display font-bold text-sm text-[#0E1F17]">{n.title}</div>
                  <p className="text-xs text-[#4A5D54]">{n.message}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {n.linkUrl && (
                    <Link
                      to={n.linkUrl}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8E4] bg-white text-xs font-semibold text-[#0E1F17]"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};
