import { IMessageComposer } from '@olympus/api';

/** Asks the server for the session block list (485). */
export class GetBlockedUsersComposer implements IMessageComposer<ConstructorParameters<typeof GetBlockedUsersComposer>>
{
    private _data: ConstructorParameters<typeof GetBlockedUsersComposer>;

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
        return;
    }
}
