/*
 * The avatar of a unit drawn away from its place inside what its effect draws: the rider of a
 * vehicle. The server asks for it with the status action "rid a,r,u", percent of a tile: a ahead of
 * the unit and r to its right, the way the unit faces, u above it. Only the avatar moves: the sprites
 * of its effect (the vehicle) stay where they are. It stays until the next "rid"; "rid 0,0,0" puts
 * the avatar back.
 */

export interface IRiderOffset
{
    ahead: number;
    right: number;
    up: number;
}

export const RIDER_OFFSET_LIMIT = 300;

const clamp = (value: number): number => Math.max(-RIDER_OFFSET_LIMIT, Math.min(RIDER_OFFSET_LIMIT, value));

const readNumber = (text: string): number =>
{
    if((text === undefined) || (text === null) || (text.trim() === '')) return NaN;

    return Number(text);
};

/* "a,r,u"; null for anything else. */
export const parseRiderOffset = (value: string): IRiderOffset =>
{
    if(!value) return null;

    const parts = value.split(',');

    if(parts.length !== 3) return null;

    const ahead = readNumber(parts[0]);
    const right = readNumber(parts[1]);
    const up = readNumber(parts[2]);

    if(!Number.isFinite(ahead) || !Number.isFinite(right) || !Number.isFinite(up)) return null;

    return { ahead: clamp(ahead), right: clamp(right), up: clamp(up) };
};

/*
 * The offset in screen pixels, for a unit facing degrees (0 is north, y - 1; 90 is east, x + 1) in a
 * room drawn at scale (64, or 32 zoomed out): a tile is scale wide and half of it high, a tile of
 * height is half of scale.
 */
export const riderOffsetOnScreen = (ahead: number, right: number, up: number, degrees: number, scale: number): { x: number, y: number } =>
{
    if(!Number.isFinite(degrees) || !Number.isFinite(scale) || (!ahead && !right && !up)) return { x: 0, y: 0 };

    const angle = ((degrees * Math.PI) / 180);
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const roomX = (((ahead * sin) + (right * cos)) / 100);
    const roomY = (((right * sin) - (ahead * cos)) / 100);

    return {
        x: (Math.round((roomX - roomY) * (scale / 2)) || 0),
        y: (Math.round(((roomX + roomY) * (scale / 4)) - ((up / 100) * (scale / 2))) || 0)
    };
};
