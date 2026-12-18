import { IMessageComposer } from '@olympus/api';

export class RequestEventsScheduleComposer implements IMessageComposer<[number]>
{
    private _data: [number];

    constructor(from: number)
    {
        this._data = [from];
    }

    public getMessageArray(): [number] { return this._data; }
    public dispose(): void { return; }
}
