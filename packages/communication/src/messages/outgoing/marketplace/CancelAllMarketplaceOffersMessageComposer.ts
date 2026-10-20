import { IMessageComposer } from '@olympus/api';

/** Header 1228, no payload: pull back every own open offer; the server answers with 1949. */
export class CancelAllMarketplaceOffersMessageComposer implements IMessageComposer<ConstructorParameters<typeof CancelAllMarketplaceOffersMessageComposer>>
{
    private _data: ConstructorParameters<typeof CancelAllMarketplaceOffersMessageComposer>;

    constructor()
    {
        this._data = [];
    }

    public getMessageArray()
    {
        return this._data;
    }

    public dispose(): void
    {
        this._data = null;
    }
}
