import { IAvatarFigureContainer, IAvatarFigureLayer } from '@olympus/api';

interface FigureLayer
{
    type: string;
    setId: number;
    colorIds: number[];
}

export class AvatarFigureContainer implements IAvatarFigureContainer
{
    private _layers: FigureLayer[];

    constructor(figure: string)
    {
        this._layers = [];

        this.parseFigure(figure);
    }

    public getPartTypeIds(): IterableIterator<string>
    {
        const types = new Set<string>();

        for(const layer of this._layers) types.add(layer.type);

        return types.values();
    }

    public hasPartType(partType: string): boolean
    {
        return !!this.firstLayer(partType);
    }

    public getPartSetId(partType: string): number
    {
        const existing = this.firstLayer(partType);

        if(!existing) return 0;

        return existing.setId;
    }

    public getPartColorIds(partType: string): number[]
    {
        const existing = this.firstLayer(partType);

        if(!existing) return [];

        return (existing.colorIds ?? []);
    }

    public getPartLayers(partType: string): IAvatarFigureLayer[]
    {
        return this._layers.filter(layer => (layer.type === partType)).map(layer => ({ setId: layer.setId, colorIds: layer.colorIds }));
    }

    public getLayers(): IAvatarFigureLayer[]
    {
        return this._layers.map(layer => ({ type: layer.type, setId: layer.setId, colorIds: layer.colorIds }));
    }

    public updatePart(setType: string, partSetId: number, colorIds: number[]): void
    {
        const existing = this.firstLayer(setType);

        if(existing)
        {
            existing.setId = partSetId;
            existing.colorIds = colorIds;

            return;
        }

        this._layers.push({ type: setType, setId: partSetId, colorIds });
    }

    public addPartLayer(setType: string, partSetId: number, colorIds: number[]): void
    {
        this._layers.push({ type: setType, setId: partSetId, colorIds });
    }

    public removePart(partType: string): void
    {
        this._layers = this._layers.filter(layer => (layer.type !== partType));
    }

    public getFigureString(): string
    {
        const parts: string[] = [];

        for(const layer of this._layers)
        {
            if(!layer.type) continue;

            parts.push([ layer.type, layer.setId, ...layer.colorIds ].join('-'));
        }

        return parts.join('.');
    }

    private firstLayer(partType: string): FigureLayer
    {
        return this._layers.find(layer => (layer.type === partType));
    }

    private parseFigure(figure: string): void
    {
        if(!figure) figure = '';

        for(const part of figure.split('.'))
        {
            const pieces = part.split('-');

            if(pieces.length >= 2)
            {
                const type = pieces[0];
                const setId = parseInt(pieces[1]);
                const colors = [];

                let index = 2;

                while(index < pieces.length)
                {
                    colors.push(parseInt(pieces[index]));

                    index++;
                }

                this.addPartLayer(type, setId, colors);
            }
        }
    }
}
