import { describe, expect, it } from 'vitest';
import { applyCustomScale, applyCustomTint, DEFAULT_SPRITE_STYLE, isSameSpriteStyle, projectTileOffset, readSpriteStyle } from './FurniStyleVisualizationPolicy';

describe('FurniStyleVisualizationPolicy', () =>
{
    it('scale: unset or invalid means 1, otherwise clamped 25..300 percent', () =>
    {
        expect(applyCustomScale(NaN)).toBe(1);
        expect(applyCustomScale(0)).toBe(1);
        expect(applyCustomScale(100)).toBe(1);
        expect(applyCustomScale(50)).toBe(0.5);
        expect(applyCustomScale(10)).toBe(0.25);
        expect(applyCustomScale(900)).toBe(3);
    });

    it('tint: negative or invalid means unset (-1)', () =>
    {
        expect(applyCustomTint(NaN)).toBe(-1);
        expect(applyCustomTint(-1)).toBe(-1);
        expect(applyCustomTint(0xFF0000)).toBe(0xFF0000);
        expect(applyCustomTint(0x1FFFFFF)).toBe(0xFFFFFF);
    });

    it('offset: half a tile along X goes down-right, along Y goes down-left, at 64 zoom', () =>
    {
        expect(projectTileOffset(50, 0, 64)).toEqual({ x: 16, y: 8 });
        expect(projectTileOffset(0, 50, 64)).toEqual({ x: -16, y: 8 });
        expect(projectTileOffset(-50, -50, 64)).toEqual({ x: 0, y: -16 });
    });

    it('offset: scales with zoom and clamps to +-99 percent', () =>
    {
        expect(projectTileOffset(50, 0, 32)).toEqual({ x: 8, y: 4 });
        const clamped = projectTileOffset(500, 0, 64);

        expect(clamped.x).toBeCloseTo(31.68);
        expect(clamped.y).toBeCloseTo(15.84);
        expect(projectTileOffset(NaN, 0, 64)).toEqual({ x: 0, y: 0 });
    });

    it('readSpriteStyle of unset values equals the default style', () =>
    {
        expect(isSameSpriteStyle(readSpriteStyle(NaN, NaN, NaN, NaN), DEFAULT_SPRITE_STYLE)).toBe(true);
        expect(isSameSpriteStyle(readSpriteStyle(150, 10, -20, 0x00FF00), DEFAULT_SPRITE_STYLE)).toBe(false);
    });
});
