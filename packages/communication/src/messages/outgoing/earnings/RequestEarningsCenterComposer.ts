import { IMessageComposer } from '@olympus/api';

export class RequestEarningsCenterComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
