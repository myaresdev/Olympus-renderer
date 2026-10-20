import { IMessageComposer } from '@olympus/api';

/** The avatar editor asks for up to `count` ready-made looks; the official client always sends 20. */
export class GetHotLooksComposer implements IMessageComposer<ConstructorParameters<typeof GetHotLooksComposer>>
{
    private _data: ConstructorParameters<typeof GetHotLooksComposer>;

    constructor(count: number = 20)
    {
        this._data = [ count ];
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
