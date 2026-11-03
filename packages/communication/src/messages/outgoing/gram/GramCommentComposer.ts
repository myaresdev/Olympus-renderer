import { IMessageComposer } from '@olympus/api';

/** Olympus plugin request (header 4856): post a comment; answered with GramComments and GramPostUpdate. */
export class GramCommentComposer implements IMessageComposer<ConstructorParameters<typeof GramCommentComposer>>
{
    private _data: ConstructorParameters<typeof GramCommentComposer>;

    constructor(photoId: number, message: string)
    {
        this._data = [ photoId, message ];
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
