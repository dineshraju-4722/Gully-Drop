package com.gullydrop.enums;

public enum PackageTier {
    BACKPACK,
    TWO_WHEELER_FOOTBOARD,
    CAR_TRUNK;

    public boolean canFit(PackageTier requiredTier) {
        if (requiredTier == null) return true;
        return this.ordinal() >= requiredTier.ordinal();
    }
}
