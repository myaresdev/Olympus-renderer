import { IAdvancedMap, IFigureDataPalette, IPalette, IPartColor } from '@olympus/api';
import { AdvancedMap } from '@olympus/utils';
import { CreateCustomPartColor, IsCustomColorId } from './CustomPartColor';
import { PartColor } from './PartColor';

export class Palette implements IPalette
{
    private _id: number;
    private _colors: IAdvancedMap<string, IPartColor>;
    private _customColors: IAdvancedMap<string, IPartColor>;

    constructor(data: IFigureDataPalette)
    {
        if(!data) throw new Error('invalid_data');

        this._id = data.id;
        this._colors = new AdvancedMap();
        this._customColors = new AdvancedMap();

        this.append(data);
    }

    public append(data: IFigureDataPalette): void
    {
        for(const color of data.colors)
        {
            const newColor = new PartColor(color);

            this._colors.add(color.id.toString(), newColor);
        }
    }

    public getColor(id: number): IPartColor
    {
        if((id === undefined) || id < 0) return null;

        const existing = this._colors.getValue(id.toString());

        if(existing || !IsCustomColorId(id)) return (existing || null);

        // Kept apart from the palette so picked colours never show up as swatches.
        const key = id.toString();
        const custom = (this._customColors.getValue(key) || CreateCustomPartColor(id));

        this._customColors.add(key, custom);

        return custom;
    }

    public get id(): number
    {
        return this._id;
    }

    public get colors(): IAdvancedMap<string, IPartColor>
    {
        return this._colors;
    }
}
