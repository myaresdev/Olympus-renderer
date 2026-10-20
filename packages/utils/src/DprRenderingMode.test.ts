import { describe, expect, it, vi } from 'vitest';
import { GetDesiredScaleMode, IsLinearScaleModeForced, SetDesiredScaleMode, WithLinearScaleMode } from './DprRenderingMode';
import { TextureUtils } from './TextureUtils';

const { render } = vi.hoisted(() => ({ render: vi.fn() }));

vi.mock('./GetRenderer', () => ({
    GetRenderer: () => ({ render })
}));

describe('forced linear scale mode', () =>
{
    it('binds linear only inside the scope, nested or not', () =>
    {
        SetDesiredScaleMode('nearest');
        expect(GetDesiredScaleMode()).toBe('nearest');

        const seen = WithLinearScaleMode(() =>
        {
            const outer = GetDesiredScaleMode();
            const inner = WithLinearScaleMode(() => GetDesiredScaleMode());

            return [outer, inner, GetDesiredScaleMode()];
        });

        expect(seen).toEqual(['linear', 'linear', 'linear']);
        expect(IsLinearScaleModeForced()).toBe(false);
        expect(GetDesiredScaleMode()).toBe('nearest');
    });

    it('releases the scope when the work throws', () =>
    {
        expect(() => WithLinearScaleMode(() => { throw new Error('boom'); })).toThrow('boom');
        expect(IsLinearScaleModeForced()).toBe(false);
    });
});

describe('TextureUtils.getDownscaledTexture', () =>
{
    it('renders the source at 1/factor with linear sampling, once per texture and factor', () =>
    {
        SetDesiredScaleMode('nearest');
        render.mockReset();

        let modeDuringRender: string = null;
        let scaleDuringRender: number = null;

        render.mockImplementation(({ container }) =>
        {
            modeDuringRender = GetDesiredScaleMode();
            scaleDuringRender = container.scale.x;
        });

        const source = { width: 64, height: 48, destroyed: false } as any;
        const reduced = TextureUtils.getDownscaledTexture(source, 2);

        expect(reduced).not.toBe(source);
        expect(reduced.width).toBe(32);
        expect(reduced.height).toBe(24);
        expect(render).toHaveBeenCalledTimes(1);
        expect(modeDuringRender).toBe('linear');

        expect(render.mock.calls[0][0].target).toBe(reduced);
        expect(scaleDuringRender).toBe(0.5);
        expect(GetDesiredScaleMode()).toBe('nearest');

        expect(TextureUtils.getDownscaledTexture(source, 2)).toBe(reduced);
        expect(render).toHaveBeenCalledTimes(1);
    });

    it('returns the texture itself for fractional or unit factors', () =>
    {
        render.mockReset();

        const source = { width: 64, height: 64, destroyed: false } as any;

        expect(TextureUtils.getDownscaledTexture(source, 1)).toBe(source);
        expect(TextureUtils.getDownscaledTexture(source, 1.5)).toBe(source);
        expect(render).not.toHaveBeenCalled();
    });
});
