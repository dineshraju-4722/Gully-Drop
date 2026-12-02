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

export const PRECISE_ACCURACY_METERS = 100;
export const MAX_AUTO_ASSIGN_ACCURACY_METERS = 1500;

function formatGeoError(geoError) {
  if (geoError?.code === 1) {
    return new Error(
      'Location permission was denied. Enable browser location permissions or choose a spot on the map.'
    );
  }
  if (geoError?.code === 3) {
    return new Error(
      'GPS location lookup timed out. Please retry or click/search directly on the map.'
    );
  }
  return new Error(
    'Unable to determine your current location right now. Use address search or click on the map.'
  );
}

function toLocationSample(position) {
  const { latitude, longitude, accuracy } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }
  const accuracyMeters = typeof accuracy === 'number' && Number.isFinite(accuracy)
    ? Math.max(1, Math.round(accuracy))
    : null;
  let accuracyTier = 'APPROXIMATE';
  if (accuracyMeters != null) {
    if (accuracyMeters <= PRECISE_ACCURACY_METERS) {
      accuracyTier = 'PRECISE';
    } else if (accuracyMeters > MAX_AUTO_ASSIGN_ACCURACY_METERS) {
      accuracyTier = 'COARSE';
    }
  }
  return {
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6)),
    accuracyMeters,
    accuracyTier,
    isCoarse: accuracyMeters != null && accuracyMeters > MAX_AUTO_ASSIGN_ACCURACY_METERS,
  };
}

export function requestBrowserLocation({
  sampleWindowMs = 3500,
  targetAccuracyMeters = 60,
} = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new Error(
          'Browser geolocation is not supported on this device. Please search or click directly on the map.'
        )
      );
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    };

    // Fallback to single-shot getCurrentPosition when watchPosition is absent (e.g. minimal test mocks)
    if (typeof navigator.geolocation.watchPosition !== 'function') {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const sample = toLocationSample(position);
          if (!sample) {
            reject(new Error('Device returned invalid GPS coordinates.'));
            return;
          }
          resolve(sample);
        },
        (geoError) => reject(formatGeoError(geoError)),
        options
      );
      return;
    }

    let bestSample = null;
    let settled = false;
    let watchId = null;
    let refineTimer = null;

    const cleanup = () => {
      if (refineTimer !== null) {
        clearTimeout(refineTimer);
        refineTimer = null;
      }
      if (watchId !== null && typeof navigator.geolocation.clearWatch === 'function') {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
    };

    const finishWithBest = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (bestSample) {
        resolve(bestSample);
      } else {
        reject(new Error('Unable to acquire a valid GPS fix. Please click or search on the map.'));
      }
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const sample = toLocationSample(position);
        if (!sample) return;

        const bestAcc = bestSample?.accuracyMeters ?? Number.POSITIVE_INFINITY;
        const currAcc = sample.accuracyMeters ?? Number.POSITIVE_INFINITY;
        if (!bestSample || currAcc < bestAcc) {
          bestSample = sample;
        }

        // Resolve right away if GPS lock meets high-precision threshold
        if (sample.accuracyMeters == null || sample.accuracyMeters <= targetAccuracyMeters) {
          finishWithBest();
        } else if (refineTimer === null) {
          // Wait briefly for a sharper WiFi/GPS lock if first reading is coarse
          refineTimer = setTimeout(finishWithBest, sampleWindowMs);
        }
      },
      (geoError) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (bestSample) {
          resolve(bestSample);
          return;
        }
        reject(formatGeoError(geoError));
      },
      options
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
