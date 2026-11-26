import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext, AuthProvider } from '../context/AuthContext';
import { HomePage } from '../pages/public/HomePage';
import { FaqPage } from '../pages/public/FaqPage';
import { DeliveryFeeEstimator } from '../components/DeliveryFeeEstimator';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { ConfirmModal } from '../components/ConfirmModal';
import { apiClient } from '../api/client';
import { UserDto } from '../types';

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('GullyDrop Public Website, Estimator, Protection & Modal Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders public HomePage value proposition and calls to action without fabricated vanity metrics', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Neighborhood deliveries carried along journeys already happening\./i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create Free Account/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /Try Interactive Demo/i })).toHaveAttribute('href', '/login');
    expect(screen.getByText(/3,000m Corridor/i)).toBeInTheDocument();
  });

  it('calculates delivery bounty via backend API mock and renders routing source disclosure', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        distanceKm: 6.2,
        estimatedTransitMinutes: 18,
        routingSource: 'OSRM_LIVE',
        routingNote: 'Computed from public OSRM road geometry.',
        packageTier: 'CAR_TRUNK',
        baseFee: 20,
        distanceFee: 31,
        tierSurcharge: 35,
        suggestedDeliveryBounty: 86,
        minimumAllowedFee: 10,
      },
    } as never);

    render(
      <MemoryRouter>
        <DeliveryFeeEstimator />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Car Trunk/i }));
    fireEvent.click(screen.getByRole('button', { name: /Calculate Estimated Bounty/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/public/estimate-fee',
        expect.objectContaining({ packageTier: 'CAR_TRUNK' })
      );
      expect(screen.getByText(/Computed from public OSRM road geometry\./i)).toBeInTheDocument();
      expect(screen.getByText(/₹86\.00/)).toBeInTheDocument();
    });
  });

  it('filters FAQ items dynamically when searching by topic keyword', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <FaqPage />
        </AuthProvider>
      </MemoryRouter>
    );

    const searchInput = screen.getByLabelText('Search FAQ');
    fireEvent.change(searchInput, { target: { value: 'PostGIS' } });

    expect(screen.getByText(/How does PostGIS match orders along my commute corridor\?/i)).toBeInTheDocument();
    expect(screen.queryByText(/Can I cancel an order/i)).not.toBeInTheDocument();
  });

  it('enforces ProtectedRoute redirects and 403 ForbiddenPage on insufficient role', () => {
    const buyerUser: UserDto = {
      id: 11,
      fullName: 'Buyer User',
      email: 'buyer@gullydrop.com',
      phone: '+919000000000',
      kycStatus: 'VERIFIED',
      trustScore: 80,
      completedTripsCount: 2,
      roles: ['BUYER'],
    };

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthContext.Provider
          value={{
            user: null,
            token: null,
            activeRole: 'BUYER',
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
            switchRole: vi.fn(),
            refreshUser: vi.fn(),
          }}
        >
          <Routes>
            <Route path="/login" element={<div>Login Page Redirected</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <div>Secret Admin Console</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page Redirected')).toBeInTheDocument();
    cleanup();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthContext.Provider
          value={{
            user: buyerUser,
            token: 'jwt-token',
            activeRole: 'BUYER',
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
            switchRole: vi.fn(),
            refreshUser: vi.fn(),
          }}
        >
          <Routes>
            <Route path="/login" element={<div>Login Page Redirected</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <div>Secret Admin Console</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByText(/HTTP 403 — ACCESS RESTRICTED/i)).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Console')).not.toBeInTheDocument();
  });

  it('triggers onConfirm and onCancel handlers in ConfirmModal cleanly', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmModal
        isOpen={true}
        title="Confirm Cancellation"
        description="Refunds escrow back to wallet."
        destructive={true}
        confirmLabel="Confirm Cancel"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Cancel' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
