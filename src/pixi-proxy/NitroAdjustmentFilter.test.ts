import { describe, expect, it } from 'vitest';
import { measureSharpScale, NitroAdjustmentFilter } from './NitroAdjustmentFilter';

describe('NitroAdjustmentFilter', () =>
{
    it('measures the sharp ramp in output pixels per input texel', () =>
    {
        expect(measureSharpScale(1.25, 1)).toBe(1.25);
        expect(measureSharpScale(2, 1)).toBe(2);
        // A downscale never widens the ramp past one texel.
        expect(measureSharpScale(0.5, 1)).toBe(1);
        expect(measureSharpScale(undefined, undefined)).toBe(1);
    });

    it('draws the room at 1x and keeps the AdjustmentFilter accessors', () =>
    {
        const filter = new NitroAdjustmentFilter({ gamma: 1.2, red: 0.5 });

        expect(filter.resolution).toBe(1);
        expect(filter.gamma).toBe(1.2);
        expect(filter.red).toBe(0.5);
        expect(filter.uniforms.uScale).toBe(1);

        filter.brightness = 0.8;
        filter.alpha = 0.9;

        expect(filter.uniforms.uBrightness).toBe(0.8);
        expect(filter.uniforms.uColor[3]).toBe(0.9);
    });
});
