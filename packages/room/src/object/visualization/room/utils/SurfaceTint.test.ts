import { describe, expect, it } from 'vitest';
import { shadeSurfaceTint } from './SurfaceTint';

describe('shadeSurfaceTint', () =>
{
    it('keeps the tint as it is on a plane in full light', () =>
    {
        expect(shadeSurfaceTint(0xFF0000, 0xFFFFFF)).toBe(0xFF0000);
        expect(shadeSurfaceTint(0x336699, 0xFFFFFF)).toBe(0x336699);
    });

    it('darkens the tint by the shade of the plane, so the faces of a wall stay apart', () =>
    {
        expect(shadeSurfaceTint(0xFF0000, 0xCCCCCC)).toBe(0xCC0000);
        expect(shadeSurfaceTint(0xFF0000, 0x999999)).toBe(0x990000);
        expect(shadeSurfaceTint(0x80FF40, 0x999999)).toBe(0x4D9926);
    });

    it('gives black for black either way', () =>
    {
        expect(shadeSurfaceTint(0x000000, 0xCCCCCC)).toBe(0);
        expect(shadeSurfaceTint(0xFFFFFF, 0x000000)).toBe(0);
    });
});
