import { IMessageComposer } from '@olympus/api';

/** Olympus plugin request (header 4854): the comments of one photo; answered with GramComments. */
export class GetGramCommentsComposer implements IMessageComposer<ConstructorParameters<typeof GetGramCommentsComposer>>
{
    private _data: ConstructorParameters<typeof GetGramCommentsComposer>;

    constructor(photoId: number)
    {
        this._data = [ photoId ];
    }

    public getMessageArray()
    {
        return this._data;
    }

    public dispose(): void
    {
        return;
    }
}
