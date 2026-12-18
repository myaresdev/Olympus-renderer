import { describe, expect, it } from 'vitest';
import { parseUnitAttachment } from './UnitAttachment';

describe('UnitAttachment', () =>
{
    it('att: the object and where the unit is from it, in tiles', () =>
    {
        expect(parseUnitAttachment('1030,1,3')).toEqual({ id: 1030, x: 1, y: 3 });
        expect(parseUnitAttachment('7,0,0')).toEqual({ id: 7, x: 0, y: 0 });
        expect(parseUnitAttachment('7, -1 ,0.5')).toEqual({ id: 7, x: -1, y: 0.5 });
    });

    it('att: anything else is refused', () =>
    {
        expect(parseUnitAttachment(undefined)).toBeNull();
        expect(parseUnitAttachment('')).toBeNull();
        expect(parseUnitAttachment('1030')).toBeNull();
        expect(parseUnitAttachment('1030,1')).toBeNull();
        expect(parseUnitAttachment('1030,1,3,0')).toBeNull();
        expect(parseUnitAttachment('a,1,3')).toBeNull();
        expect(parseUnitAttachment('1030,,3')).toBeNull();
        expect(parseUnitAttachment('1030,1,Infinity')).toBeNull();
    });

    it('att: no object, or an offset out of reach, is refused rather than bent', () =>
    {
        expect(parseUnitAttachment('0,1,3')).toBeNull();
        expect(parseUnitAttachment('-4,1,3')).toBeNull();
        expect(parseUnitAttachment('10.5,1,3')).toBeNull();
        expect(parseUnitAttachment('1030,21,0')).toBeNull();
        expect(parseUnitAttachment('1030,0,-20.5')).toBeNull();
        expect(parseUnitAttachment('1030,20,-20')).toEqual({ id: 1030, x: 20, y: -20 });
    });
});
