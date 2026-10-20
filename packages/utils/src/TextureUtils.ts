import { Container, ExtractImageOptions, ExtractOptions, ExtractSystem, GenerateTextureOptions, GetPixelsOutput, ICanvas, Matrix, RenderTexture, Renderer, Sprite, Texture } from 'pixi.js';
import { GetDesiredImageResolution, WithLinearScaleMode } from './DprRenderingMode';
import { GetRenderer } from './GetRenderer';

export class TextureUtils
{
    private static downscaledTextures: WeakMap<Texture, Map<number, Texture>> = new WeakMap();

    public static generateTexture(options: GenerateTextureOptions | Container): Texture
    {
        return this.getRenderer().textureGenerator.generateTexture(this.withImageResolution(options));
    }

    public static generateTextureFromImage(image: HTMLImageElement): Texture
    {
        return Texture.from(image);
    }

    public static async generateImage(options: ExtractImageOptions | Container | Texture): Promise<HTMLImageElement>
    {
        if(!options) return null;

        if(options instanceof Texture)
        {
            if(options.destroyed || !options.source || options.source.destroyed) return null;
        }
        else if(options instanceof Container)
        {
            if(options.destroyed) return null;
        }

        try
        {
            return await this.getExtractor().image(this.withImageResolution(options)) as HTMLImageElement;
        }
        catch(e)
        {
            return null;
        }
    }

    public static async generateImageUrl(options: ExtractImageOptions | Container | Texture): Promise<string>
    {
        if(!options) return null;

        if(options instanceof Texture)
        {
            if(options.destroyed || !options.source || options.source.destroyed) return null;
        }
        else if(options instanceof Container)
        {
            if(options.destroyed) return null;
        }

        try
        {
            return await this.getExtractor().base64(this.withImageResolution(options));
        }
        catch(e)
        {
            return null;
        }
    }

    public static generateCanvas(options: ExtractOptions | Container | Texture): ICanvas
    {
        return this.getExtractor().canvas(this.withImageResolution(options));
    }

    public static clearRenderTexture(texture: Texture): Texture
    {
        return this.writeToTexture(new Sprite(Texture.EMPTY), texture);
    }

    public static createRenderTexture(width: number, height: number): Texture
    {
        if((width < 0) || (height < 0)) return null;

        return RenderTexture.create({ width, height });
    }

    public static createAndFillRenderTexture(width: number, height: number, color: number = 16777215): Texture
    {
        if((width < 0) || (height < 0)) return null;

        return this.clearAndFillRenderTexture(this.createRenderTexture(width, height), color);
    }

    public static createAndWriteRenderTexture(width: number, height: number, container: Container, transform: Matrix = null): Texture
    {
        if((width < 0) || (height < 0)) return null;

        return this.writeToTexture(container, this.createRenderTexture(width, height), true, transform);
    }

    public static clearAndFillRenderTexture(texture: Texture, color: number = 16777215): Texture
    {
        if(!texture) return null;

        const sprite = new Sprite(Texture.WHITE);

        sprite.tint = color;

        sprite.width = texture.width;
        sprite.height = texture.height;

        return this.writeToTexture(sprite, texture);
    }

    public static writeToTexture(container: Container, target: Texture, clear: boolean = true, transform: Matrix = null): Texture
    {
        if(!container || !target) return null;

        this.getRenderer().render({
            container,
            target,
            clear,
            transform
        });

        return target;
    }

    public static flipTextureHorizontal(texture: Texture): Texture
    {
        if(!texture) return null;

        const matrix = new Matrix();

        matrix.scale(-1, 1);
        matrix.translate(texture.width, 0);

        return this.createAndWriteRenderTexture(texture.width, texture.height, new Sprite(texture), matrix);
    }

    public static flipTextureVertical(texture: Texture): Texture
    {
        if(!texture) return null;

        const matrix = new Matrix();

        matrix.scale(1, -1);
        matrix.translate(0, texture.height);

        return this.createAndWriteRenderTexture(texture.width, texture.height, new Sprite(texture), matrix);
    }

    public static flipTextureHorizontalAndVertical(texture: Texture): Texture
    {
        if(!texture) return null;

        const matrix = new Matrix();

        matrix.scale(-1, -1);
        matrix.translate(texture.width, texture.height);

        return this.createAndWriteRenderTexture(texture.width, texture.height, new Sprite(texture), matrix);
    }

    public static getPixels(options: ExtractOptions | Container | Texture): GetPixelsOutput
    {
        return this.getExtractor().pixels(options);
    }

    /**
     * The texture reduced by an integer factor, each output pixel the average
     * of its factor x factor block, cached per source texture. A sprite drawn
     * at 1/factor with nearest filtering would keep one pixel per block
     * instead. The copy samples linear and keeps that whatever the global
     * mode is: it only ever shows below 1x, where a fractional device pixel
     * ratio would otherwise double random rows of it.
     */
    public static getDownscaledTexture(texture: Texture, factor: number): Texture
    {
        if(!texture || (texture === Texture.EMPTY) || texture.destroyed || !Number.isInteger(factor) || (factor < 2)) return texture;

        let byFactor = this.downscaledTextures.get(texture);
        const cached = byFactor?.get(factor);

        if(cached && !cached.destroyed) return cached;

        const width = Math.max(1, Math.round(texture.width / factor));
        const height = Math.max(1, Math.round(texture.height / factor));
        const target = RenderTexture.create({ width, height, resolution: 1, scaleMode: 'linear' });

        if(!target) return texture;

        (target.source as unknown as { nitroFixedScaleMode: boolean }).nitroFixedScaleMode = true;

        const sprite = new Sprite(texture);

        sprite.scale.set(1 / factor);

        WithLinearScaleMode(() => this.writeToTexture(sprite, target));

        sprite.destroy();

        if(!byFactor)
        {
            byFactor = new Map();

            this.downscaledTextures.set(texture, byFactor);
        }

        byFactor.set(factor, target);

        texture.once?.('destroy', () =>
        {
            byFactor.delete(factor);

            target.destroy(true);
        });

        return target;
    }

    /**
     * Pixi's extract and texture generator default to the renderer's resolution,
     * which may be fractional (renderer.resolution = 'device'): callers that do
     * not pin one get the integer image ratio instead.
     */
    private static withImageResolution<T extends { resolution?: number }>(options: T | Container | Texture): T
    {
        if((options instanceof Container) || (options instanceof Texture))
        {
            return { target: options, resolution: GetDesiredImageResolution() } as unknown as T;
        }

        if(options.resolution) return options;

        return { ...options, resolution: GetDesiredImageResolution() };
    }

    public static getRenderer(): Renderer
    {
        return GetRenderer();
    }

    public static getExtractor(): ExtractSystem
    {
        return this.getRenderer().extract;
    }
}
