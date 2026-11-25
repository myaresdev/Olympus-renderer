/* Where an avatar sitting on a furni is drawn, relative to the centre of its tile: percent of a tile along the room axes. */

export interface ISeatOffset
{
    x: number;
    y: number;
}

export type SeatOffsetsByDirection = { [direction: string]: ISeatOffset };

/* Furni face multiples of 90 degrees; anything else snaps to the nearest one. */
export const quarterTurnDegrees = (degrees: number): number =>
{
    if(!Number.isFinite(degrees)) return 0;

    return ((((Math.round(degrees / 90) % 4) + 4) % 4) * 90);
};

/* A furni can also face a diagonal: a seat offset belongs to one of the eight directions and is never borrowed from the quarter turn next to it. */
export const eighthTurnDegrees = (degrees: number): number =>
{
    if(!Number.isFinite(degrees)) return 0;

    return ((((Math.round(degrees / 45) % 8) + 8) % 8) * 45);
};

/* The asset size is the one at 0 degrees: a quarter turn swaps the two sides. On a diagonal the tiles are not a rectangle and only the server knows them: the origin tile is the one sure to be under the furni. */
export const isInsideFootprint = (tileX: number, tileY: number, originX: number, originY: number, sizeX: number, sizeY: number, degrees: number): boolean =>
{
    let width = Math.max(1, (sizeX || 1));
    let height = Math.max(1, (sizeY || 1));

    if((eighthTurnDegrees(degrees) % 90) !== 0) return ((tileX === originX) && (tileY === originY));

    const turn = quarterTurnDegrees(degrees);

    if((turn === 90) || (turn === 270)) [ width, height ] = [ height, width ];

    return ((tileX >= originX) && (tileX < (originX + width)) && (tileY >= originY) && (tileY < (originY + height)));
};

/* logic.model.seatOffsets as found in the asset, keeping only directions with two finite numbers. */
export const readSeatOffsets = (raw: unknown): SeatOffsetsByDirection =>
{
    if(!raw || (typeof raw !== 'object')) return null;

    const offsets: SeatOffsetsByDirection = {};

    let count = 0;

    for(const [ key, value ] of Object.entries(raw as Record<string, { x?: unknown, y?: unknown }>))
    {
        const degrees = Number(key);
        const x = Number(value?.x);
        const y = Number(value?.y);

        if((key.trim() === '') || !Number.isFinite(degrees) || !Number.isFinite(x) || !Number.isFinite(y)) continue;

        offsets[eighthTurnDegrees(degrees).toString()] = { x, y };
        count++;
    }

    return (count ? offsets : null);
};

export const hasSeatOffsets = (offsets: SeatOffsetsByDirection): boolean =>
{
    return (!!offsets && (Object.keys(offsets).length > 0));
};

/* What the asset declares for the direction the furni faces; nothing declared means the centre of the tile. */
export const assetSeatOffset = (offsets: SeatOffsetsByDirection, degrees: number): ISeatOffset =>
{
    const offset = (offsets && offsets[eighthTurnDegrees(degrees).toString()]);

    if(!offset) return { x: 0, y: 0 };

    return { x: offset.x, y: offset.y };
};

export const addSeatOffsets = (a: ISeatOffset, b: ISeatOffset): ISeatOffset =>
{
    return { x: ((a?.x || 0) + (b?.x || 0)), y: ((a?.y || 0) + (b?.y || 0)) };
};
