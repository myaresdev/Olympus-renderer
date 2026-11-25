import { describe, expect, it } from 'vitest';
import { projectTileOffset } from '../object/visualization/furniture/FurniStyleVisualizationPolicy';
import { addSeatOffsets, assetSeatOffset, eighthTurnDegrees, hasSeatOffsets, isInsideFootprint, quarterTurnDegrees, readSeatOffsets } from './SeatOffsetPolicy';

describe('SeatOffsetPolicy', () =>
{
    it('direction: snaps to a quarter turn between 0 and 270', () =>
    {
        expect(quarterTurnDegrees(0)).toBe(0);
        expect(quarterTurnDegrees(90)).toBe(90);
        expect(quarterTurnDegrees(270)).toBe(270);
        expect(quarterTurnDegrees(360)).toBe(0);
        expect(quarterTurnDegrees(-90)).toBe(270);
        expect(quarterTurnDegrees(100)).toBe(90);
        expect(quarterTurnDegrees(NaN)).toBe(0);
    });

    it('direction: a seat offset is looked up on one of eight directions', () =>
    {
        expect(eighthTurnDegrees(0)).toBe(0);
        expect(eighthTurnDegrees(45)).toBe(45);
        expect(eighthTurnDegrees(315)).toBe(315);
        expect(eighthTurnDegrees(360)).toBe(0);
        expect(eighthTurnDegrees(-45)).toBe(315);
        expect(eighthTurnDegrees(100)).toBe(90);
        expect(eighthTurnDegrees(NaN)).toBe(0);
    });

    it('seat offset: a furni facing a diagonal does not take the offset of the quarter turn next to it', () =>
    {
        const offsets = readSeatOffsets({ 0: { x: 0, y: 25 }, 270: { x: 25, y: 0 } });

        for(const degrees of [ 45, 135, 225, 315 ]) expect(assetSeatOffset(offsets, degrees)).toEqual({ x: 0, y: 0 });

        const diagonal = readSeatOffsets({ 0: { x: 0, y: 25 }, 315: { x: 10, y: 10 } });

        expect(diagonal).toEqual({ 0: { x: 0, y: 25 }, 315: { x: 10, y: 10 } });
        expect(assetSeatOffset(diagonal, 315)).toEqual({ x: 10, y: 10 });
        expect(assetSeatOffset(diagonal, 0)).toEqual({ x: 0, y: 25 });
    });

    it('footprint: a 2 x 5 furni covers 2 x 5 tiles at 0 and 180 degrees, 5 x 2 at 90 and 270', () =>
    {
        for(const degrees of [ 0, 180 ])
        {
            expect(isInsideFootprint(8, 13, 7, 9, 2, 5, degrees)).toBe(true);
            expect(isInsideFootprint(9, 9, 7, 9, 2, 5, degrees)).toBe(false);
            expect(isInsideFootprint(7, 14, 7, 9, 2, 5, degrees)).toBe(false);
        }

        for(const degrees of [ 90, 270 ])
        {
            expect(isInsideFootprint(11, 10, 7, 9, 2, 5, degrees)).toBe(true);
            expect(isInsideFootprint(12, 9, 7, 9, 2, 5, degrees)).toBe(false);
            expect(isInsideFootprint(7, 11, 7, 9, 2, 5, degrees)).toBe(false);
        }

        expect(isInsideFootprint(6, 9, 7, 9, 2, 5, 0)).toBe(false);
        expect(isInsideFootprint(7, 8, 7, 9, 2, 5, 0)).toBe(false);
    });

    it('footprint: on a diagonal only the origin tile counts, the rectangle of the quarter turn next to it does not', () =>
    {
        for(const degrees of [ 45, 135, 225, 315 ])
        {
            expect(isInsideFootprint(7, 9, 7, 9, 2, 5, degrees)).toBe(true);
            expect(isInsideFootprint(8, 9, 7, 9, 2, 5, degrees)).toBe(false);
            expect(isInsideFootprint(7, 10, 7, 9, 2, 5, degrees)).toBe(false);
            expect(isInsideFootprint(6, 10, 7, 9, 2, 5, degrees)).toBe(false);
        }
    });

    it('footprint: a missing size counts as one tile', () =>
    {
        expect(isInsideFootprint(3, 4, 3, 4, 0, NaN, 0)).toBe(true);
        expect(isInsideFootprint(4, 4, 3, 4, 0, NaN, 0)).toBe(false);
    });

    it('asset data: keeps directions with two finite numbers, drops the rest', () =>
    {
        expect(readSeatOffsets(undefined)).toBeNull();
        expect(readSeatOffsets('x')).toBeNull();
        expect(readSeatOffsets({})).toBeNull();
        expect(readSeatOffsets({ 0: { x: 'a', y: 1 }, front: { x: 1, y: 1 }, '': { x: 1, y: 1 } })).toBeNull();
        expect(readSeatOffsets({ 0: { x: 0, y: 25 }, 270: { x: 25, y: 0 }, 90: { x: 1 } })).toEqual({ 0: { x: 0, y: 25 }, 270: { x: 25, y: 0 } });
        expect(readSeatOffsets({ 360: { x: '5', y: -5 } })).toEqual({ 0: { x: 5, y: -5 } });
    });

    it('seat offset: the one declared for the direction the furni faces, none otherwise', () =>
    {
        const offsets = readSeatOffsets({ 0: { x: 0, y: 25 }, 270: { x: 25, y: 0 } });

        expect(hasSeatOffsets(offsets)).toBe(true);
        expect(hasSeatOffsets(null)).toBe(false);
        expect(hasSeatOffsets({})).toBe(false);

        expect(assetSeatOffset(offsets, 0)).toEqual({ x: 0, y: 25 });
        expect(assetSeatOffset(offsets, 270)).toEqual({ x: 25, y: 0 });
        expect(assetSeatOffset(offsets, 90)).toEqual({ x: 0, y: 0 });
        expect(assetSeatOffset(offsets, 180)).toEqual({ x: 0, y: 0 });
        expect(assetSeatOffset(null, 0)).toEqual({ x: 0, y: 0 });
    });

    it('seat offset: the copy handed out is not the stored one', () =>
    {
        const offsets = readSeatOffsets({ 0: { x: 0, y: 25 } });
        const offset = assetSeatOffset(offsets, 0);

        offset.y = 99;

        expect(assetSeatOffset(offsets, 0)).toEqual({ x: 0, y: 25 });
    });

    it('seat offset: adds to the Builders Tool offset of the same furni', () =>
    {
        expect(addSeatOffsets({ x: 10, y: -20 }, { x: 25, y: 0 })).toEqual({ x: 35, y: -20 });
        expect(addSeatOffsets({ x: 0, y: 0 }, { x: 0, y: 25 })).toEqual({ x: 0, y: 25 });
        expect(addSeatOffsets(null, { x: 0, y: 25 })).toEqual({ x: 0, y: 25 });
    });

    it('on screen: a quarter tile along Y is 8 px left and 4 px down, along X 8 px right and 4 px down', () =>
    {
        expect(projectTileOffset(0, 25, 64)).toEqual({ x: -8, y: 4 });
        expect(projectTileOffset(25, 0, 64)).toEqual({ x: 8, y: 4 });
    });
});
