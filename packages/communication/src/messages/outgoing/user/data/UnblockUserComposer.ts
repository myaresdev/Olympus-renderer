import { IMessageComposer } from '@olympus/api';

/** Unblocks a user by id (1886). */
export class UnblockUserComposer implements IMessageComposer<ConstructorParameters<typeof UnblockUserComposer>>
{
    private _data: ConstructorParameters<typeof UnblockUserComposer>;

    constructor(userId: number)
    {
        this._data = [ userId ];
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
