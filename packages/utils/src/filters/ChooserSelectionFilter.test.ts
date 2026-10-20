import { describe, expect, it } from 'vitest';
import { ChooserSelectionFilter } from './ChooserSelectionFilter';

describe('ChooserSelectionFilter', () =>
{
    it('keeps the furni colours and only lowers the alpha a little', () =>
    {
        const filter = new ChooserSelectionFilter();
        const fragment = filter.glProgram.fragment;

        expect(filter.alpha).toBe(0.72);
        expect(fragment).toContain('mix(currentColor.rgb, lineColor');
        expect(fragment).toContain('currentColor.a * uAlpha');
        expect(fragment).not.toContain('uColor');
    });

    it('clamps the alpha to [0, 1]', () =>
    {
        const filter = new ChooserSelectionFilter([1, 1, 1], 4);

        expect(filter.alpha).toBe(1);

        filter.alpha = -2;

        expect(filter.alpha).toBe(0);
    });
});
