import { IMessageComposer } from '@olympus/api';

export class DeleteScheduledEventComposer implements IMessageComposer<[number, number]>
{
    private _data: [number, number];

    constructor(from: number, startsAt: number)
    {
        this._data = [from, startsAt];
    }

    public getMessageArray(): [number, number] { return this._data; }
    public dispose(): void { return; }
}
