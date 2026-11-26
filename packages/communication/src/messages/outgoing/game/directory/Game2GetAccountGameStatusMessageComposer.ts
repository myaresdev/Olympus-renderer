import { IMessageComposer } from '@olympus/api';

/**
 * The name is the client's; on Arcturus this header (11) is answered with the status of the game
 * (`GameStatusMessageEvent`: the maintenance flag), not with the account status.
 */
export class Game2GetAccountGameStatusMessageComposer implements IMessageComposer<ConstructorParameters<typeof Game2GetAccountGameStatusMessageComposer>>
{
    private _data: ConstructorParameters<typeof Game2GetAccountGameStatusMessageComposer>;

    constructor(gameTypeId: number)
    {
        this._data = [ gameTypeId ];
    }

    dispose(): void
    {
        this._data = null;
    }

    public getMessageArray()
    {
        return this._data;
    }
}
