import { describe, expect, it } from 'vitest';
import { parseMoveDuration, parseUnitOffset, UnitOffsetBlend } from './UnitOffset';

describe('UnitOffset', () =>
{
    it('ofs: two or three numbers, percent of a tile and milliseconds', () =>
    {
        expect(parseUnitOffset('-50,0')).toEqual({ x: -50, y: 0, duration: 0 });
        expect(parseUnitOffset('35.9,-35.9,400')).toEqual({ x: 35.9, y: -35.9, duration: 400 });
    });

    it('ofs: anything else is refused', () =>
    {
        expect(parseUnitOffset(undefined)).toBeNull();
        expect(parseUnitOffset('')).toBeNull();
        expect(parseUnitOffset('10')).toBeNull();
        expect(parseUnitOffset('1,2,3,4')).toBeNull();
        expect(parseUnitOffset('a,0')).toBeNull();
        expect(parseUnitOffset(',0')).toBeNull();
        expect(parseUnitOffset('0,Infinity')).toBeNull();
    });

    it('ofs: kept within a tile and within ten seconds', () =>
    {
        expect(parseUnitOffset('500,-500,99999')).toEqual({ x: 99, y: -99, duration: 10000 });
        expect(parseUnitOffset('0,0,-5')).toEqual({ x: 0, y: 0, duration: 0 });
    });

    it('dur: milliseconds of the move, refused when not a number', () =>
    {
        expect(parseMoveDuration('180')).toBe(180);
        expect(parseMoveDuration('1')).toBe(50);
        expect(parseMoveDuration('99999')).toBe(10000);
        expect(parseMoveDuration('x')).toBeNull();
        expect(parseMoveDuration(undefined)).toBeNull();
    });

    it('blend: no duration jumps at once', () =>
    {
        const blend = new UnitOffsetBlend();

        expect(blend.at(0)).toEqual({ x: 0, y: 0 });

        blend.set(-50, 0, 0, 1000);

        expect(blend.at(1000)).toEqual({ x: -50, y: 0 });
    });

    it('blend: moves at constant speed and stops at the target', () =>
    {
        const blend = new UnitOffsetBlend();

        blend.set(-50, 20, 400, 1000);

        expect(blend.at(1000)).toEqual({ x: 0, y: 0 });
        expect(blend.at(1100)).toEqual({ x: -12.5, y: 5 });
        expect(blend.at(1400)).toEqual({ x: -50, y: 20 });
        expect(blend.at(5000)).toEqual({ x: -50, y: 20 });
    });

    it('blend: a new target starts from where the unit is drawn now', () =>
    {
        const blend = new UnitOffsetBlend();

        blend.set(-40, 0, 400, 0);
        blend.set(0, 0, 400, 200);

        expect(blend.at(200)).toEqual({ x: -20, y: 0 });
        expect(blend.at(400)).toEqual({ x: -10, y: 0 });
        expect(blend.at(600)).toEqual({ x: 0, y: 0 });
    });
});
