export interface IAvatarFigureLayer
{
    type?: string;
    setId: number;
    colorIds: number[];
}

export interface IAvatarFigureContainer
{
    getPartTypeIds(): IterableIterator<string>;
    hasPartType(type: string): boolean;
    getPartSetId(type: string): number;
    getPartColorIds(type: string): number[];
    getPartLayers(type: string): IAvatarFigureLayer[];
    getLayers(): IAvatarFigureLayer[];
    updatePart(type: string, partSetId: number, colorIds: number[]): void;
    addPartLayer(type: string, partSetId: number, colorIds: number[]): void;
    removePart(type: string): void;
    getFigureString(): string;
}
