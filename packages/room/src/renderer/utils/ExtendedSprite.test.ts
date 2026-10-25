import { Point, Texture, TextureSource } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { ExtendedSprite } from './ExtendedSprite';

vi.mock('@olympus/utils', () => ({
    GetRenderer: () => null,
    TextureUtils: {}
}));

const createSprite = (scaleX: number, scaleY: number): ExtendedSprite =>
{
    const source = new TextureSource({ width: 10, height: 10, resolution: 1 });

    // Fully opaque hit map: every texel is a hit, so only the geometry decides.
    (source as unknown as { hitMap: Uint8Array }).hitMap = new Uint8Array(10 * 10 * 4).fill(255);

    const sprite = new ExtendedSprite({ texture: new Texture({ source }) });

    sprite.scale.set(scaleX, scaleY);

    return sprite;
};

describe('ExtendedSprite.containsPoint', () =>
{
    it('hits inside the unscaled texture', () =>
    {
        const sprite = createSprite(1, 1);

        expect(sprite.containsPoint(new Point(5, 5))).toBe(true);
        expect(sprite.containsPoint(new Point(15, 5))).toBe(false);
    });

    it('hits the whole drawn area of a sprite zoomed to 300%', () =>
    {
        const sprite = createSprite(3, 3);

        expect(sprite.containsPoint(new Point(25, 25))).toBe(true);
        expect(sprite.containsPoint(new Point(28, 28))).toBe(true);
        expect(sprite.containsPoint(new Point(31, 5))).toBe(false);
    });

    it('rejects points outside a sprite shrunk to 50%', () =>
    {
        const sprite = createSprite(0.5, 0.5);

        expect(sprite.containsPoint(new Point(4, 4))).toBe(true);
        expect(sprite.containsPoint(new Point(7, 7))).toBe(false);
    });

    it('mirrors the hit area for a flipped zoomed sprite', () =>
    {
        const sprite = createSprite(-3, 3);

        expect(sprite.containsPoint(new Point(-25, 5))).toBe(true);
        expect(sprite.containsPoint(new Point(25, 5))).toBe(false);
    });
});
