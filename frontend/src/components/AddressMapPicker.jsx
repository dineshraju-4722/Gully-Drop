import React from 'react';
import { MapLocationPicker } from './MapLocationPicker';

/**
 * Compatibility wrapper delegating single-pin map picking, address search,
 * reverse geocoding, and current-location selection to MapLocationPicker.
 */
export const AddressMapPicker = ({ latitude, longitude, address = '', onChange, height = '240px' }) => {
  return (
    <MapLocationPicker
      mode="single"
      value={
        Number.isFinite(latitude) && Number.isFinite(longitude)
          ? { address, latitude, longitude }
          : null
      }
      onChange={(nextLoc) => {
        if (nextLoc) {
          onChange?.(nextLoc.latitude, nextLoc.longitude, nextLoc.address);
        }
      }}
      height={height}
    />
  );
};
