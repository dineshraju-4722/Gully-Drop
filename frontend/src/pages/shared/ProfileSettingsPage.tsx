import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { MainLayout } from '../../layouts/MainLayout';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { resolveMediaUrl } from '../../components/CatalogVisual';
import { NotificationPreferenceDto } from '../../types';
import { User, Lock, Bell, Upload } from 'lucide-react';

export const ProfileSettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [prefs, setPrefs] = useState<NotificationPreferenceDto>({
    orderUpdates: true,
    escrowAlerts: true,
    marketingUpdates: false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    apiClient
      .get('/api/users/me')
      .then((res) => {
        const u = res.data;
        setFullName(u.fullName || '');
        setPhone(u.phone || '');
        setBio(u.bio || '');
        setAvatarUrl(u.avatarUrl || '');
      })
      .catch(() => {});

    apiClient
      .get<NotificationPreferenceDto>('/api/notifications/preferences')
      .then((res) => setPrefs(res.data))
      .catch(() => {});
  }, []);

  const handleUploadAvatar = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'avatars');
    try {
      const res = await apiClient.post<{ fileUrl: string }>('/api/media/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAvatarUrl(res.data.fileUrl);
      showToast('Avatar uploaded cleanly. Save Profile to persist.', 'info');
    } catch {
      showToast('Avatar upload failed.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiClient.put('/api/users/me', { fullName, phone, bio, avatarUrl });
      await refreshUser();
      showToast('Profile settings saved.', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await apiClient.post('/api/users/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated cleanly.', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Unable to change password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      await apiClient.put('/api/notifications/preferences', prefs);
      showToast('Notification preferences saved.', 'success');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <Breadcrumbs items={[{ label: 'Workspace', to: '/dashboard' }, { label: 'Profile & Settings' }]} />

        <div>
          <h1 className="font-display text-2xl font-bold text-[#0E1F17]">Profile, Security &amp; Preferences</h1>
          <p className="text-sm text-[#4A5D54]">Manage your public storefront/commuter bio, credentials, and alert channels.</p>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[#0E1F17]">
            <User className="w-4 h-4 text-emerald-700" />
            <span>Personal Information</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 overflow-hidden flex items-center justify-center font-display font-bold text-xl text-emerald-800">
              {avatarUrl ? (
                <img src={resolveMediaUrl(avatarUrl) || ''} alt={fullName} className="w-full h-full object-cover" />
              ) : (
                (fullName || 'GD').slice(0, 2).toUpperCase()
              )}
            </div>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-700" />
              <span>Upload Avatar Photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadAvatar(f);
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone Number</label>
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Short Bio / Neighborhood Note</label>
            <textarea rows={2} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm" />
          </div>

          <button type="submit" disabled={savingProfile} className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Change Password */}
          <form onSubmit={handleChangePassword} className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 font-display font-bold text-base text-[#0E1F17]">
              <Lock className="w-4 h-4 text-emerald-700" />
              <span>Change Password</span>
            </div>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="New Password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E4] text-sm"
            />
            <button type="submit" disabled={savingPassword} className="px-4 py-2 rounded-xl bg-[#0E1F17] text-white text-xs font-semibold cursor-pointer">
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          {/* Notification Preferences */}
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 font-display font-bold text-base text-[#0E1F17]">
              <Bell className="w-4 h-4 text-emerald-700" />
              <span>Notification Preferences</span>
            </div>
            <div className="space-y-2.5 text-xs font-medium text-[#0E1F17]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prefs.orderUpdates} onChange={(e) => setPrefs((p) => ({ ...p, orderUpdates: e.target.checked }))} />
                <span>Real-time Order Handoff &amp; Delivery Status Alerts</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prefs.escrowAlerts} onChange={(e) => setPrefs((p) => ({ ...p, escrowAlerts: e.target.checked }))} />
                <span>Wallet Escrow Locks, Settlements &amp; Refund Alerts</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prefs.marketingUpdates} onChange={(e) => setPrefs((p) => ({ ...p, marketingUpdates: e.target.checked }))} />
                <span>Occasional Neighborhood Corridor Announcements</span>
              </label>
            </div>
            <button type="button" disabled={savingPrefs} onClick={handleSavePreferences} className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};
