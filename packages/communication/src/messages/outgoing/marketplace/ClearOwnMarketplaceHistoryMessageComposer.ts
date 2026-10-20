import { IMessageComposer } from '@olympus/api';

/**
 * Header 2058: clear one own-offers tab. `state` is the MarketPlaceOfferState being cleared and
 * the official client only ever sends SOLD (2) or EXPIRED (3).
 */
export class ClearOwnMarketplaceHistoryMessageComposer implements IMessageComposer<ConstructorParameters<typeof ClearOwnMarketplaceHistoryMessageComposer>>
{
    private _data: ConstructorParameters<typeof ClearOwnMarketplaceHistoryMessageComposer>;

    constructor(state: number)
    {
        this._data = [state];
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
