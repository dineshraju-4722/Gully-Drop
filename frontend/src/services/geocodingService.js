import { apiClient } from '../api/client';

/**
 * Shared geocoding, reverse-geocoding, browser geolocation, and OSRM route preview client.
 * Address search uses explicit submission only (never keystroke autocomplete) via backend
 * proxy `/api/geocoding/*`, respecting Nominatim rate limits, caching, and attribution.
 */
export async function searchAddresses(query, limit = 6) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) {
    return {
      provider: 'NOMINATIM',
      attribution: '© OpenStreetMap contributors',
      available: true,
      cached: false,
      errorMessage: 'Please enter at least 2 characters to search for a place or street.',
      results: [],
    };
  }

  try {
    const res = await apiClient.get('/api/geocoding/search', {
      params: { q: trimmed, limit },
    });
    return (
      res.data || {
        provider: 'NOMINATIM',
        attribution: '© OpenStreetMap contributors',
        available: false,
        results: [],
        errorMessage: 'No response received from address search service.',
      }
    );
  } catch (err) {
    const serverMessage = err?.response?.data?.message;
    return {
      provider: 'NOMINATIM',
      attribution: '© OpenStreetMap contributors',
      available: false,
      cached: false,
      errorMessage:
        serverMessage ||
        'Address search is temporarily unavailable. You can still click or drag pins directly on the map.',
      results: [],
    };
  }
}

export async function reverseGeocodePoint(latitude, longitude) {
  try {
    const res = await apiClient.get('/api/geocoding/reverse', {
      params: {
        lat: Number(latitude.toFixed(6)),
        lng: Number(longitude.toFixed(6)),
      },
    });
    const payload = res.data;
    const first = payload?.results?.[0] || null;
    return {
      available: Boolean(payload?.available),
      attribution: payload?.attribution || '© OpenStreetMap contributors',
      address: first?.shortLabel || first?.displayName || null,
      fullDisplayName: first?.displayName || null,
      errorMessage: payload?.errorMessage || null,
    };
  } catch {
    return {
      available: false,
      attribution: '© OpenStreetMap contributors',
      address: null,
      fullDisplayName: null,
      errorMessage: 'Address lookup unavailable. Your selected map location is preserved.',
    };
  }
}

export function requestBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new Error(
          'Browser geolocation is not supported on this device. Please search or click directly on the map.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          reject(new Error('Device returned invalid GPS coordinates.'));
          return;
        }
        resolve({
          latitude: Number(latitude.toFixed(6)),
          longitude: Number(longitude.toFixed(6)),
          accuracyMeters: typeof accuracy === 'number' ? Math.round(accuracy) : null,
        });
      },
      (geoError) => {
        if (geoError?.code === 1) {
          reject(
            new Error(
              'Location permission was denied. Enable browser location permissions or choose a spot on the map.'
            )
          );
          return;
        }
        if (geoError?.code === 3) {
          reject(
            new Error(
              'GPS location lookup timed out. Please retry or click/search directly on the map.'
            )
          );
          return;
        }
        reject(
          new Error(
            'Unable to determine your current location right now. Use address search or click on the map.'
          )
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  });
}

export async function previewCommuteRoute({
  originLatitude,
  originLongitude,
  destinationLatitude,
  destinationLongitude,
  maxDetourMinutes = 15,
  availableCapacityTier = 'BACKPACK',
}) {
  const res = await apiClient.post('/api/trips/preview', {
    originLatitude,
    originLongitude,
    destinationLatitude,
    destinationLongitude,
    maxDetourMinutes,
    availableCapacityTier,
  });
  return res.data;
}
