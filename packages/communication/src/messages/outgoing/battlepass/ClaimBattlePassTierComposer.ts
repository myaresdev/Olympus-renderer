import { IMessageComposer } from '@olympus/api';

export class ClaimBattlePassTierComposer implements IMessageComposer<ConstructorParameters<typeof ClaimBattlePassTierComposer>>
{
    private _data: ConstructorParameters<typeof ClaimBattlePassTierComposer>;

    constructor(level: number)
    {
        this._data = [level];
    }

    public dispose(): void
    {
        this._data = null;
    }

    public getMessageArray()
    {
        return this._data;
    }
}
