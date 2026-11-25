import { IAssetDimension } from './IAssetDimension';

export interface IAssetLogicModel
{
    dimensions?: IAssetDimension;
    directions?: number[];
    /* Where whoever sits on the furni is drawn, per furni direction in degrees: percent of a tile along the room axes. */
    seatOffsets?: { [direction: string]: { x: number, y: number } };
}
