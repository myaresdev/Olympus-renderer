import { IMessageComposer } from '@olympus/api';

export class SaveScheduledEventComposer implements IMessageComposer<[number, number, string]>
{
    private _data: [number, number, string];

    constructor(from: number, startsAt: number, title: string)
    {
        this._data = [from, startsAt, title];
    }

    public getMessageArray(): [number, number, string] { return this._data; }
    public dispose(): void { return; }
}
