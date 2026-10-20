import { describe, expect, it } from 'vitest';
import { CreateCustomPartColor, CUSTOM_COLOR_ID_BASE, EncodeCustomColorId, GetCustomColorRgb, IsCustomColorId } from './CustomPartColor';
import { Palette } from './Palette';

describe('custom part colours', () =>
{
    it('encodes an rgb value in the id and reads it back', () =>
    {
        const id = EncodeCustomColorId(0x12abef);

        expect(id).toBe(CUSTOM_COLOR_ID_BASE | 0x12abef);
        expect(GetCustomColorRgb(id)).toBe(0x12abef);
        expect(IsCustomColorId(id)).toBe(true);
    });

    it('only treats the reserved range as custom', () =>
    {
        expect(IsCustomColorId(1)).toBe(false);
        expect(IsCustomColorId(CUSTOM_COLOR_ID_BASE - 1)).toBe(false);
        expect(IsCustomColorId(CUSTOM_COLOR_ID_BASE)).toBe(true);
        expect(IsCustomColorId((CUSTOM_COLOR_ID_BASE * 2) - 1)).toBe(true);
        expect(IsCustomColorId(CUSTOM_COLOR_ID_BASE * 2)).toBe(false);
        expect(IsCustomColorId(1.5)).toBe(false);
    });

    it('builds a selectable free part colour with the encoded rgb', () =>
    {
        const color = CreateCustomPartColor(EncodeCustomColorId(0x000000));

        expect(color.rgb).toBe(0);
        expect(color.clubLevel).toBe(0);
        expect(color.isSelectable).toBe(true);
    });

    it('lets the palette resolve custom ids while keeping unknown ids null', () =>
    {
        const palette = new Palette({ id: 1, colors: [ { id: 1, index: 0, club: 0, selectable: true, hexCode: '4c311e' } ] });

        expect(palette.getColor(1).rgb).toBe(0x4c311e);
        expect(palette.getColor(2)).toBeNull();
        expect(palette.getColor(EncodeCustomColorId(0xff0000)).rgb).toBe(0xff0000);
        expect(palette.getColor(EncodeCustomColorId(0xff0000))).toBe(palette.getColor(EncodeCustomColorId(0xff0000)));
        expect(palette.colors.getValues().map(color => color.id)).toEqual([ 1 ]);
    });
});
