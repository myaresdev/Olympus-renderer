import { NitroLogger, TextureUtils } from '@olympus/utils';
import { Texture } from 'pixi.js';

export class TexturePool
{
    private static MAX_IDLE: number = 1800;
    private static MAX_POOL_SIZE: number = 200;

    private _textures: { [index: string]: { [index: string]: Texture[] } } = {};
    private _totalTextures: number = 0;
    private _runCount: number = 0;

    public getTotalTextures(): number
    {
        let total = 0;

        for(const width in this._textures)
        {
            for(const height in this._textures[width])
            {
                total += this._textures[width][height].length;
            }
        }

        this._totalTextures = total;

        return this._totalTextures;
    }

    public getTexture(width: number, height: number): Texture
    {
        // Only read here: a lookup used to create an empty bucket for every size ever asked for, and run() walked all
        // of them every second for the rest of the session.
        const bucket = this._textures[width]?.[height];

        if(bucket?.length)
        {
            const texture = bucket.shift();

            if(!bucket.length) this.dropBucket(width, height);

            if(texture)
            {
                this._totalTextures--;

                return texture;
            }
        }

        return TextureUtils.createRenderTexture(width, height);
    }

    public putTexture(texture: Texture)
    {
        if(!texture) return;

        if(this._totalTextures >= TexturePool.MAX_POOL_SIZE)
        {
            //@ts-ignore
            delete texture.source.hitMap;

            if(!texture.destroyed) texture.destroy(true);

            return;
        }

        if(!this._textures[texture.width]) this._textures[texture.width] = {};

        if(!this._textures[texture.width][texture.height]) this._textures[texture.width][texture.height] = [];

        //@ts-ignore
        delete texture.source.hitMap;

        this._textures[texture.width][texture.height].push(texture);

        this._totalTextures++;
    }

    public run(): void
    {
        this._runCount++;

        if(!this._totalTextures) return;

        for(const width in this._textures)
        {
            // Held here: dropping the last bucket of a width removes the width from the map while it is walked.
            const heights = this._textures[width];

            for(const height in heights)
            {
                const textures = heights[height];

                for(let i = textures.length - 1; i >= 0; i--)
                {
                    const texture = textures[i];
                    const source = texture.source;

                    if((source._touched > -1) && (this._runCount - source._touched) > TexturePool.MAX_IDLE)
                    {
                        //@ts-ignore
                        delete texture.source.hitMap;

                        if(!source.destroyed) texture.destroy(true);

                        textures.splice(i, 1);

                        this._totalTextures--;
                    }
                }

                if(!textures.length) this.dropBucket(width, height);
            }
        }
    }

    private dropBucket(width: number | string, height: number | string): void
    {
        const heights = this._textures[width];

        if(!heights) return;

        delete heights[height];

        if(!Object.keys(heights).length) delete this._textures[width];
    }

    /** Visible for tests: the sizes that still hold a bucket. */
    public get bucketCount(): number
    {
        let count = 0;

        for(const width in this._textures) count += Object.keys(this._textures[width]).length;

        return count;
    }

    public get textures(): { [index: string]: { [index: string]: Texture[] } }
    {
        return this._textures;
    }
}
