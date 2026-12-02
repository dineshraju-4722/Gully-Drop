import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { WalletContext } from '../context/WalletContext';
import { ProductDetailsPage } from '../pages/buyer/ProductDetailsPage';
import { apiClient } from '../api/client';

vi.mock('../components/DeliveryMap', () => ({
  DeliveryMap: () => <div data-testid="delivery-map-mock" />,
}));

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('Product Image Gallery & Verified Ratings Section', () => {
  const sampleProduct = {
    id: 10,
    sellerId: 2,
    sellerName: 'Fresh Corner Bakery',
    title: 'Artisan Sourdough Bread',
    description: 'Stone-baked sourdough loaf.',
    price: 220,
    category: 'Bakery',
    packageTier: 'BACKPACK',
    maxTransitMinutes: 45,
    pickupLatitude: 12.9756,
    pickupLongitude: 77.6066,
    pickupAddress: 'MG Road Metro Station, Bengaluru',
    isAvailable: true,
    stockQuantity: 12,
    imageUrl: '/images/products/sourdough-bread.jpg',
    galleryUrls: ['/images/products/sourdough-bread.jpg', '/images/products/coffee-beans.jpg'],
    averageRating: 4.5,
    reviewCount: 2,
  };

  const sampleReviews = [
    {
      id: 1,
      orderId: 91,
      reviewerName: 'Rahul Buyer',
      rating: 5,
      comment: 'Crusty outside and tender crumb!',
      createdAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 2,
      orderId: 92,
      reviewerName: 'Vikram Neighbor',
      rating: 4,
      comment: 'Fresh loaf arrived on schedule.',
      createdAt: '2026-11-29T11:00:00Z',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockImplementation((url) => {
      if (url === '/api/products/10') return Promise.resolve({ data: sampleProduct });
      if (url === '/api/reviews/product/10') return Promise.resolve({ data: sampleReviews });
      if (url === '/api/wishlist') return Promise.resolve({ data: [] });
      if (url === '/api/reviews/eligible-orders/10') {
        return Promise.resolve({ data: [{ id: 105, status: 'COMPLETED' }] });
      }
      if (url === '/api/notifications/unread-count') return Promise.resolve({ data: { unreadCount: 0 } });
      if (url === '/api/cart') return Promise.resolve({ data: { sellerGroups: [], totalItems: 0 } });
      return Promise.resolve({ data: [] });
    });
    apiClient.post.mockResolvedValue({ data: { id: 3 } });
  });

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={['/products/10']}>
        <AuthContext.Provider
          value={{
            user: { id: 1, fullName: 'Rahul Buyer', email: 'buyer@gullydrop.com', roles: ['BUYER'] },
            token: 'jwt',
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
            refreshUser: vi.fn(),
            hasRole: (r) => r === 'BUYER',
          }}
        >
          <WalletContext.Provider
            value={{
              wallet: { availableBalance: 1200, lockedEscrowBalance: 0 },
              ledger: [],
              refreshWallet: vi.fn(),
              topUp: vi.fn(),
            }}
          >
            <CartProvider>
              <Routes>
                <Route path="/products/:id" element={<ProductDetailsPage />} />
              </Routes>
            </CartProvider>
          </WalletContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>
    );

  it('displays multi-image gallery controls, star breakdown filters, and direct review submission', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Artisan Sourdough Bread')).toBeInTheDocument();
    });

    // Multi-image gallery switching and lightbox
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next product image/i }));
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    // Ratings overview + filter by 5 stars
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('2 verified reviews')).toBeInTheDocument();
    expect(screen.getByText('Crusty outside and tender crumb!')).toBeInTheDocument();
    expect(screen.getByText('Fresh loaf arrived on schedule.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /5 .*1 \(50%\)/i }));
    expect(screen.getByText('Crusty outside and tender crumb!')).toBeInTheDocument();
    expect(screen.queryByText('Fresh loaf arrived on schedule.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear filter/i }));
    expect(screen.getByText('Fresh loaf arrived on schedule.')).toBeInTheDocument();

    // Direct product rating submission for delivered order #105
    expect(screen.getByText(/Verified Order #105/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Rate 4 stars' }));
    fireEvent.change(screen.getByPlaceholderText(/Share quality, freshness/i), {
      target: { value: 'Great neighborhood bakery loaf!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Verified Review' }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/api/reviews', {
        orderId: 105,
        reviewType: 'PRODUCT',
        rating: 4,
        comment: 'Great neighborhood bakery loaf!',
      });
    });
  });
});
