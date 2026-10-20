import { AlphaTolerance } from '@olympus/api';

export const normalizeOpacityMultiplier = (value: number, fallback = 1): number =>
{
    if(!Number.isFinite(value)) return fallback;

    return Math.max(0, Math.min(1, value));
};

export const composeFurnitureAlphaMultiplier = (baseMultiplier: number, wiredMultiplier: number, hidden: boolean): number =>
{
    if(hidden) return 0;

    return normalizeOpacityMultiplier(baseMultiplier) * normalizeOpacityMultiplier(wiredMultiplier);
};

/* Builders Tool opacity, 0..100 percent; unset (NaN/undefined) means fully visible. */
export const applyCustomAlpha = (percent: number): number =>
{
    if(!Number.isFinite(percent)) return 1;

    return Math.max(0, Math.min(100, percent)) / 100;
};

export const furnitureAlphaTolerance = (layerIgnoresMouse: boolean, wiredClickThrough: boolean): number =>
{
    return (layerIgnoresMouse || wiredClickThrough)
        ? AlphaTolerance.MATCH_NOTHING
        : AlphaTolerance.MATCH_OPAQUE_PIXELS;
};
