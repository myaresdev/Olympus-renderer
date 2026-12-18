import { IRoomGeometry } from '@olympus/api';
import { Texture } from 'pixi.js';
import { floorMarkAlpha } from '../../utils/FloorTrail';
import { RoomObjectSpriteVisualization } from './RoomObjectSpriteVisualization';

/*
 * One mark of a floor trail (utils/FloorTrail): a dark spot centred on the object's place, flat on the
 * floor, that fades with its age and is never under the mouse. Whoever made the object removes it.
 */
export class FloorMarkVisualization extends RoomObjectSpriteVisualization
{
    /* Sort depth of the avatar shadow: over the floor, under what stands near. */
    private static DEPTH: number = 1;
    private static HALF_SCALE: number = 32;
    private static SIZE: [ number, number ] = [ 10, 5 ];
    private static SIZE_HALF_SCALE: [ number, number ] = [ 6, 3 ];
    private static NEVER_HIT: number = 256;

    private static _textures: Map<string, Texture> = new Map();

    private _born: number = -1;
    private _alpha: number = -1;

    constructor()
    {
        super();

        this.createSprites(1);
    }

    /* A black ellipse width by height, made once for every mark of that size. */
    private static texture(width: number, height: number): Texture
    {
        const key = `${ width }x${ height }`;
        const existing = FloorMarkVisualization._textures.get(key);

        if(existing) return existing;

        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d');

        if(!context) throw new Error('No 2d context for the floor mark texture');

        context.fillStyle = '#000000';
        context.beginPath();
        context.ellipse((width / 2), (height / 2), (width / 2), (height / 2), 0, 0, (Math.PI * 2));
        context.fill();

        const texture = Texture.from(canvas, true);

        FloorMarkVisualization._textures.set(key, texture);

        return texture;
    }

    public update(geometry: IRoomGeometry, time: number, update: boolean, skipUpdate: boolean): void
    {
        if(!this.object || !geometry) return;

        const sprite = this.getSprite(0);

        if(!sprite) return;

        let changed = false;

        if(this._scale !== geometry.scale)
        {
            this._scale = geometry.scale;

            const [ width, height ] = ((geometry.scale <= FloorMarkVisualization.HALF_SCALE) ? FloorMarkVisualization.SIZE_HALF_SCALE : FloorMarkVisualization.SIZE);

            sprite.texture = FloorMarkVisualization.texture(width, height);
            sprite.offsetX = -(width / 2);
            sprite.offsetY = -Math.floor(height / 2);
            sprite.relativeDepth = FloorMarkVisualization.DEPTH;
            sprite.skipMouseHandling = true;
            sprite.alphaTolerance = FloorMarkVisualization.NEVER_HIT;

            changed = true;
        }

        if(this._born < 0) this._born = time;

        const alpha = floorMarkAlpha(time - this._born);

        if(alpha !== this._alpha)
        {
            this._alpha = alpha;

            sprite.alpha = alpha;
            sprite.visible = (alpha > 0);

            changed = true;
        }

        if(changed) this.updateSpriteCounter++;
    }
}
