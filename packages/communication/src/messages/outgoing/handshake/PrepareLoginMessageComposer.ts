import { IMessageComposer } from '@olympus/api';

/** The ticket of a socket opened before the visitor enters: it signs in without going online (Olympus plugin). */
export class PrepareLoginMessageComposer implements IMessageComposer<ConstructorParameters<typeof PrepareLoginMessageComposer>>
{
    private _data: ConstructorParameters<typeof PrepareLoginMessageComposer>;

    constructor(ticket: string)
    {
        this._data = [ ticket ];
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
