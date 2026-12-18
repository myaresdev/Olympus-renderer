/*
 * A unit carried by a floor object: the rider of a vehicle that is a furni. The server asks for it
 * with the status action "att id,x,y": the unit is drawn x, y tiles from where the object id is
 * drawn, and as high above it as its status puts it above its tile, frame by frame: it moves when
 * the object does, with no movement of its own, and never a frame ahead of it or behind. It lasts
 * until the unit's next status: one without "att" puts the unit where that status says.
 */

export interface IUnitAttachment
{
    id: number;
    x: number;
    y: number;
}

export const UNIT_ATTACHMENT_LIMIT = 20;

const readNumber = (text: string): number =>
{
    if((text === undefined) || (text === null) || (text.trim() === '')) return NaN;

    return Number(text);
};

/* "id,x,y"; null for anything else: an offset out of reach is not clamped, the unit would be drawn where nobody asked. */
export const parseUnitAttachment = (value: string): IUnitAttachment =>
{
    if(!value) return null;

    const parts = value.split(',');

    if(parts.length !== 3) return null;

    const id = readNumber(parts[0]);
    const x = readNumber(parts[1]);
    const y = readNumber(parts[2]);

    if(!Number.isInteger(id) || (id <= 0) || !Number.isFinite(x) || !Number.isFinite(y)) return null;

    if((Math.abs(x) > UNIT_ATTACHMENT_LIMIT) || (Math.abs(y) > UNIT_ATTACHMENT_LIMIT)) return null;

    return { id, x, y };
};
