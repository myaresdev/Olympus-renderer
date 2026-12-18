import { describe, expect, it } from 'vitest';
import { parseRiderOffset, riderOffsetOnScreen } from './RiderOffset';

describe('RiderOffset', () =>
{
    it('rid: three numbers, percent of a tile ahead, to the right and up', () =>
    {
        expect(parseRiderOffset('20,-10,35')).toEqual({ ahead: 20, right: -10, up: 35 });
        expect(parseRiderOffset('0,0,0')).toEqual({ ahead: 0, right: 0, up: 0 });
        expect(parseRiderOffset('12.5, -7 ,0')).toEqual({ ahead: 12.5, right: -7, up: 0 });
    });

    it('rid: anything else is refused', () =>
    {
        expect(parseRiderOffset(undefined)).toBeNull();
        expect(parseRiderOffset('')).toBeNull();
        expect(parseRiderOffset('10,20')).toBeNull();
        expect(parseRiderOffset('1,2,3,4')).toBeNull();
        expect(parseRiderOffset('a,0,0')).toBeNull();
        expect(parseRiderOffset('0,,0')).toBeNull();
        expect(parseRiderOffset('0,0,Infinity')).toBeNull();
    });

    it('rid: numbers past the limit are clamped', () =>
    {
        expect(parseRiderOffset('900,-900,301')).toEqual({ ahead: 300, right: -300, up: 300 });
    });

    it('screen: nothing asked is no offset, whatever the direction', () =>
    {
        expect(riderOffsetOnScreen(0, 0, 0, 135, 64)).toEqual({ x: 0, y: 0 });
        expect(riderOffsetOnScreen(50, 0, 0, NaN, 64)).toEqual({ x: 0, y: 0 });
    });

    it('screen: up is half the scale for a tile, straight up', () =>
    {
        expect(riderOffsetOnScreen(0, 0, 100, 0, 64)).toEqual({ x: 0, y: -32 });
        expect(riderOffsetOnScreen(0, 0, 100, 270, 64)).toEqual({ x: 0, y: -32 });
        expect(riderOffsetOnScreen(0, 0, -50, 90, 64)).toEqual({ x: 0, y: 16 });
    });

    it('screen: ahead follows the way the unit faces', () =>
    {
        // north is y - 1: up and to the right on the screen
        expect(riderOffsetOnScreen(100, 0, 0, 0, 64)).toEqual({ x: 32, y: -16 });
        // east is x + 1: down and to the right
        expect(riderOffsetOnScreen(100, 0, 0, 90, 64)).toEqual({ x: 32, y: 16 });
        expect(riderOffsetOnScreen(100, 0, 0, 180, 64)).toEqual({ x: -32, y: 16 });
        expect(riderOffsetOnScreen(100, 0, 0, 270, 64)).toEqual({ x: -32, y: -16 });
        // north-east runs along the screen, to the right
        expect(riderOffsetOnScreen(100, 0, 0, 45, 64)).toEqual({ x: 45, y: 0 });
        expect(riderOffsetOnScreen(-100, 0, 0, 0, 64)).toEqual({ x: -32, y: 16 });
    });

    it('screen: right is a quarter turn clockwise of ahead', () =>
    {
        expect(riderOffsetOnScreen(0, 100, 0, 0, 64)).toEqual(riderOffsetOnScreen(100, 0, 0, 90, 64));
        expect(riderOffsetOnScreen(0, 100, 0, 90, 64)).toEqual(riderOffsetOnScreen(100, 0, 0, 180, 64));
        expect(riderOffsetOnScreen(0, 100, 0, 225, 64)).toEqual(riderOffsetOnScreen(100, 0, 0, 315, 64));
    });

    it('screen: the three add up, and halve zoomed out', () =>
    {
        expect(riderOffsetOnScreen(50, 25, 50, 0, 64)).toEqual({ x: 24, y: -20 });
        expect(riderOffsetOnScreen(50, 25, 50, 0, 32)).toEqual({ x: 12, y: -10 });
    });
});
