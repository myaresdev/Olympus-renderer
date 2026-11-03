import { IMessageComposer } from '@olympus/api';

/** Olympus plugin request (header 4852): like (true) or unlike (false) a photo; answered with GramPostUpdate. */
export class GramLikeComposer implements IMessageComposer<ConstructorParameters<typeof GramLikeComposer>>
{
    private _data: ConstructorParameters<typeof GramLikeComposer>;

    constructor(photoId: number, liked: boolean)
    {
        this._data = [ photoId, liked ];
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
