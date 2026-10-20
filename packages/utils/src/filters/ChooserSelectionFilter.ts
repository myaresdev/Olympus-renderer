import { Color, ColorSource, Filter, FilterSystem, GlProgram, RenderSurface, Texture } from 'pixi.js';

export class ChooserSelectionFilter extends Filter
{
    public uniforms: {
        uLineColor: Float32Array,
        uAlpha: number,
        uTime: number
    };

    private _lineColor!: Color;

    constructor(
        lineColor: ColorSource = [0.700, 0.880, 0.950],
        alpha: number = 0.72
    )
    {
        const glProgram = GlProgram.from({
            vertex: `in vec2 aPosition;
            out vec2 vTextureCoord;

            uniform vec4 uInputSize;
            uniform vec4 uOutputFrame;
            uniform vec4 uOutputTexture;

            vec4 filterVertexPosition(void)
            {
                vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
                position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
                position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
                return vec4(position, 0.0, 1.0);
            }

            vec2 filterTextureCoord(void)
            {
                return aPosition * (uOutputFrame.zw * uInputSize.zw);
            }

            void main(void)
            {
                gl_Position = filterVertexPosition();
                vTextureCoord = filterTextureCoord();
            }`,
            fragment: `
            in vec2 vTextureCoord;
            out vec4 finalColor;

            uniform sampler2D uTexture;
            uniform vec3 uLineColor;
            uniform float uAlpha;
            uniform float uTime;

            void main(void) {
                vec4 currentColor = texture(uTexture, vTextureCoord);

                if(currentColor.a <= 0.0) {
                    finalColor = vec4(0.0);
                    return;
                }

                float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
                vec3 lineColor = uLineColor * currentColor.a;

                if(currentColor.r == 0.0 && currentColor.g == 0.0 && currentColor.b == 0.0) {
                    finalColor = vec4(lineColor * (0.75 + 0.25 * pulse), currentColor.a);
                    return;
                }

                vec3 glow = mix(currentColor.rgb, lineColor, 0.18 + 0.12 * pulse);

                finalColor = vec4(glow * uAlpha, currentColor.a * uAlpha);
            }
            `,
            name: 'chooser-selection-filter',
        });

        super({
            gpuProgram: null,
            glProgram,
            resources: {
                chooserUniforms: {
                    uLineColor: { value: new Float32Array(3), type: 'vec3<f32>' },
                    uAlpha: { value: 1.0, type: 'f32' },
                    uTime: { value: 0.0, type: 'f32' }
                }
            }
        });

        this.uniforms = this.resources.chooserUniforms.uniforms;

        this._lineColor = new Color();
        this.lineColor = lineColor;
        this.alpha = alpha;
    }

    public apply(
        filterManager: FilterSystem,
        input: Texture,
        output: RenderSurface,
        clearMode: boolean,
    ): void
    {
        filterManager.applyFilter(this, input, output, clearMode);
    }

    public get lineColor(): ColorSource
    {
        return this._lineColor.value as ColorSource;
    }

    public set lineColor(value: ColorSource)
    {
        this._lineColor.setValue(value);

        const [r, g, b] = this._lineColor.toArray();

        this.uniforms.uLineColor[0] = r;
        this.uniforms.uLineColor[1] = g;
        this.uniforms.uLineColor[2] = b;
    }

    public get alpha(): number
    {
        return this.uniforms.uAlpha;
    }

    public set alpha(value: number)
    {
        this.uniforms.uAlpha = Math.min(1, Math.max(0, value));
    }

    public get time(): number
    {
        return this.uniforms.uTime;
    }

    public set time(value: number)
    {
        this.uniforms.uTime = value;
    }
}
