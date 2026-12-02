import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { WalletContext } from '../context/WalletContext';
import { CommuterDashboard } from '../pages/CommuterDashboard';
import { MapLocationPicker } from '../components/MapLocationPicker';
import { apiClient } from '../api/client';

const fitBoundsMock = vi.fn();
const setViewMock = vi.fn();
let capturedClickHandler = null;

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map-container">{children}</div>,
  TileLayer: () => <div data-testid="leaflet-tiles" />,
  useMap: () => ({
    fitBounds: fitBoundsMock,
    setView: setViewMock,
    getZoom: () => 13,
  }),
  useMapEvents: (handlers) => {
    capturedClickHandler = handlers?.click || null;
    return null;
  },
  Marker: ({ position, draggable, eventHandlers, children }) => (
    <div
      data-testid={draggable ? 'draggable-marker' : 'static-marker'}
      data-position={JSON.stringify(position)}
      data-draggable={String(Boolean(draggable))}
      onClick={() => {
        if (draggable && eventHandlers?.dragend) {
          eventHandlers.dragend({
            target: {
              getLatLng: () => ({ lat: 12.9592, lng: 77.6974 }),
            },
          });
        }
      }}
    >
      {children}
    </div>
  ),
  Popup: ({ children }) => <div>{children}</div>,
  Polyline: ({ positions, pathOptions }) => (
    <div
      data-testid="route-polyline"
      data-positions={JSON.stringify(positions)}
      data-color={pathOptions?.color}
    />
  ),
  Circle: ({ center, radius }) => (
    <div data-testid="corridor-circle" data-center={JSON.stringify(center)} data-radius={radius} />
  ),
}));

vi.mock('leaflet', () => ({
  default: {
    divIcon: vi.fn((opts) => opts),
    latLngBounds: vi.fn((pts) => ({ pts })),
  },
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

const demoCommuter = {
  id: 3,
  fullName: 'Vikram Commuter',
  email: 'commuter@gullydrop.com',
  roles: ['COMMUTER', 'BUYER'],
  kycStatus: 'VERIFIED',
  trustScore: 85,
  completedTripsCount: 8,
};

function renderCommuterDashboard() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          user: demoCommuter,
          token: 'jwt-commuter',
          activeRole: 'COMMUTER',
          isLoading: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
          switchRole: vi.fn(),
          refreshUser: vi.fn().mockResolvedValue(undefined),
        }}
      >
        <WalletContext.Provider
          value={{
            wallet: { availableBalance: 1000, lockedEscrowBalance: 0, totalBalance: 1000 },
            refreshWallet: vi.fn().mockResolvedValue(undefined),
            topUp: vi.fn(),
          }}
        >
          <CommuterDashboard />
        </WalletContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('Interactive Commuter Route Selection & MapLocationPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedClickHandler = null;
  });

  it('supports map click placement, reverse geocoding, marker drag update, swap, and reset in MapLocationPicker', async () => {
    vi.mocked(apiClient.get).mockImplementation((url, config) => {
      if (url === '/api/geocoding/reverse') {
        const lat = config?.params?.lat;
        if (Math.abs(lat - 12.9784) < 0.01) {
          return Promise.resolve({
            data: { available: true, results: [{ shortLabel: 'Indiranagar Metro, Bengaluru' }] },
          });
        }
        if (Math.abs(lat - 12.9592) < 0.01) {
          return Promise.resolve({
            data: { available: true, results: [{ shortLabel: 'Marathahalli Bridge, Bengaluru' }] },
          });
        }
        return Promise.resolve({
          data: { available: true, results: [{ shortLabel: 'Koramangala 4th Block, Bengaluru' }] },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const Wrapper = () => {
      const [origin, setOrigin] = React.useState(null);
      const [dest, setDest] = React.useState(null);
      return (
        <MapLocationPicker
          mode="route"
          origin={origin}
          destination={dest}
          onOriginChange={setOrigin}
          onDestinationChange={setDest}
          onSwap={() => {
            setOrigin(dest);
            setDest(origin);
          }}
          onClear={() => {
            setOrigin(null);
            setDest(null);
          }}
          routePreview={
            origin && dest
              ? {
                  distanceKm: 6.4,
                  estimatedDurationMinutes: 19,
                  routingSource: 'OSRM_LIVE',
                  verifiedRoute: true,
                  corridorRadiusMeters: 3000,
                  routeCoordinates: [
                    [origin.latitude, origin.longitude],
                    [dest.latitude, dest.longitude],
                  ],
                }
              : null
          }
        />
      );
    };

    render(<Wrapper />);

    // 1. Click map to set Starting Location (auto reverse geocodes)
    expect(capturedClickHandler).toBeTruthy();
    capturedClickHandler({ latlng: { lat: 12.9784, lng: 77.6408 } });

    await waitFor(() => {
      expect(screen.getByDisplayValue('Indiranagar Metro, Bengaluru')).toBeInTheDocument();
    });

    // 2. Click map to set Destination (auto-advanced target after origin selected)
    capturedClickHandler({ latlng: { lat: 12.9352, lng: 77.6245 } });

    await waitFor(() => {
      expect(screen.getByDisplayValue('Koramangala 4th Block, Bengaluru')).toBeInTheDocument();
      expect(screen.getByTestId('route-polyline')).toBeInTheDocument();
      expect(screen.getAllByTestId('corridor-circle').length).toBeGreaterThanOrEqual(2);
      expect(fitBoundsMock).toHaveBeenCalled();
    });

    // 3. Drag starting marker -> recalculates and updates address cleanly
    const markers = screen.getAllByTestId('draggable-marker');
    fireEvent.click(markers[0]);
    await waitFor(() => {
      expect(screen.getByDisplayValue('Marathahalli Bridge, Bengaluru')).toBeInTheDocument();
    });

    // 4. Swap locations
    fireEvent.click(screen.getByRole('button', { name: /Swap Locations/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Starting Location/i)).toHaveValue('Koramangala 4th Block, Bengaluru');
      expect(screen.getByLabelText(/Destination Location/i)).toHaveValue('Marathahalli Bridge, Bengaluru');
    });

    // 5. Reset clears both fields
    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getByLabelText(/Starting Location/i)).toHaveValue('');
    expect(screen.getByLabelText(/Destination Location/i)).toHaveValue('');
  });

  it('handles explicit address search, geocoding failure fallback, and geolocation permission denial gracefully', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        provider: 'NOMINATIM',
        attribution: '© OpenStreetMap contributors',
        available: true,
        results: [
          {
            shortLabel: 'KSR Bengaluru Railway Station, Majestic',
            displayName: 'KSR Bengaluru City Junction, Kempegowda, Bengaluru',
            latitude: 12.9781,
            longitude: 77.5699,
            type: 'station',
          },
        ],
      },
    });

    const onOriginChange = vi.fn();
    render(
      <MapLocationPicker
        mode="route"
        origin={null}
        destination={null}
        onOriginChange={onOriginChange}
        onDestinationChange={vi.fn()}
      />
    );

    const searchInput = screen.getByLabelText(/Search origin address/i);
    // Typing must NOT auto-call Nominatim endpoint
    fireEvent.change(searchInput, { target: { value: 'Bengaluru Railway Station' } });
    expect(apiClient.get).not.toHaveBeenCalled();

    // Explicit click on Search triggers single Nominatim lookup
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByText('KSR Bengaluru Railway Station, Majestic')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('KSR Bengaluru Railway Station, Majestic'));
    expect(onOriginChange).toHaveBeenCalledWith({
      address: 'KSR Bengaluru Railway Station, Majestic',
      latitude: 12.9781,
      longitude: 77.5699,
    });

    // Graceful geocoding error still keeps map interaction functional
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Network down'));
    fireEvent.change(searchInput, { target: { value: 'Offline Street' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/temporarily unavailable/i);
    });

    // Geolocation denial never assigns fake location
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok, err) => err({ code: 1 }),
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Use My Current Location/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/permission was denied/i);
    });
    expect(onOriginChange).toHaveBeenCalledTimes(1);
  });

  it('replaces manual lat/lng inputs in CommuterDashboard with OSRM preview and prevents invalid route publish', async () => {
    vi.mocked(apiClient.get).mockImplementation((url) => {
      if (url === '/api/commuter/analytics') {
        return Promise.resolve({
          data: { totalEarnedBounty: 420, pendingEscrowBounty: 60, completedDeliveriesCount: 5 },
        });
      }
      if (url === '/api/users/trust') {
        return Promise.resolve({
          data: { canAcceptOrders: true, unrestricted: true },
        });
      }
      if (url === '/api/geocoding/search') {
        return Promise.resolve({
          data: {
            available: true,
            attribution: '© OpenStreetMap contributors',
            results: [
              { shortLabel: 'MG Road Metro, Bengaluru', latitude: 12.9756, longitude: 77.6066 },
              { shortLabel: 'HSR Sector 1, Bengaluru', latitude: 12.9116, longitude: 77.6389 },
            ],
          },
        });
      }
      return Promise.resolve({ data: [] });
    });

    vi.mocked(apiClient.post).mockImplementation((url) => {
      if (url === '/api/trips/preview') {
        return Promise.resolve({
          data: {
            distanceKm: 8.9,
            estimatedDurationMinutes: 23,
            routingSource: 'ROAD_FACTOR_ESTIMATE',
            verifiedRoute: false,
            routingNote: 'OSRM unreachable; showing estimated urban road distance/time heuristic.',
            corridorRadiusMeters: 3000,
            routeCoordinates: [
              [12.9756, 77.6066],
              [12.9116, 77.6389],
            ],
          },
        });
      }
      return Promise.resolve({ data: { id: 101 } });
    });

    const { container } = renderCommuterDashboard();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Publish New Commute Trip/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Publish New Commute Trip/i }));

    // Confirm zero manual coordinate inputs exist
    expect(container.querySelectorAll('input[step="0.0001"]').length).toBe(0);

    // Search and select origin
    const originSearch = screen.getByLabelText(/Search origin address/i);
    fireEvent.change(originSearch, { target: { value: 'MG Road' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(screen.getByText('MG Road Metro, Bengaluru')).toBeInTheDocument());
    fireEvent.click(screen.getByText('MG Road Metro, Bengaluru'));

    // Click Select Destination and search destination
    fireEvent.click(screen.getByRole('button', { name: /Select Destination/i }));
    const destSearch = screen.getByLabelText(/Search destination address/i);
    fireEvent.change(destSearch, { target: { value: 'HSR' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(screen.getByText('HSR Sector 1, Bengaluru')).toBeInTheDocument());
    fireEvent.click(screen.getByText('HSR Sector 1, Bengaluru'));

    // Route preview renders distance/duration + Estimated badge
    await waitFor(() => {
      expect(screen.getByText('8.9 km')).toBeInTheDocument();
      expect(screen.getByText('~23 min')).toBeInTheDocument();
      expect(screen.getByText('Estimated Route')).toBeInTheDocument();
    });

    // Enabling strict OSRM route verification disables Publish Commute when heuristic only
    const strictCheckbox = screen.getByLabelText(/Require verified OSRM road route/i);
    fireEvent.click(strictCheckbox);
    expect(screen.getByRole('button', { name: 'Publish Commute' })).toBeDisabled();

    // Turning strict off re-enables and publishes full route + readable addresses
    fireEvent.click(strictCheckbox);
    expect(screen.getByRole('button', { name: 'Publish Commute' })).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Publish Commute' }));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/trips',
        expect.objectContaining({
          originLatitude: 12.9756,
          originLongitude: 77.6066,
          destinationLatitude: 12.9116,
          destinationLongitude: 77.6389,
          originAddress: 'MG Road Metro, Bengaluru',
          destinationAddress: 'HSR Sector 1, Bengaluru',
        })
      );
    });
  });

  it('rejects silently assigning coarse IP geolocation and selects the highest-accuracy watchPosition fix', async () => {
    const onOriginChange = vi.fn();

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        available: true,
        attribution: '© OpenStreetMap contributors',
        results: [{ shortLabel: '42 12th Main Road, Indiranagar, Bengaluru' }],
      },
    });

    // Coarse IP geolocation (>1500m) must warn instead of silently assigning Start
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok) =>
          ok({
            coords: { latitude: 12.9999, longitude: 77.7777, accuracy: 12000 },
          }),
      },
    });

    render(
      <MapLocationPicker
        mode="route"
        origin={null}
        destination={null}
        onOriginChange={onOriginChange}
        onDestinationChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Use My Current Location/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/coarse network\/IP estimate/i);
    });
    expect(onOriginChange).not.toHaveBeenCalled();

    // Precise watchPosition fix (first coarse, second 22m precise) picks the sharp GPS reading cleanly
    const clearWatchMock = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        clearWatch: clearWatchMock,
        watchPosition: (ok) => {
          ok({ coords: { latitude: 12.9901, longitude: 77.6501, accuracy: 2400 } });
          ok({ coords: { latitude: 12.9784, longitude: 77.6408, accuracy: 22 } });
          return 99;
        },
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Use My Current Location/i }));
    await waitFor(() => {
      expect(onOriginChange).toHaveBeenCalledWith({
        address: '42 12th Main Road, Indiranagar, Bengaluru',
        latitude: 12.9784,
        longitude: 77.6408,
      });
    });
    expect(screen.getByText(/±22m accuracy/i)).toBeInTheDocument();
  });
});
