import { IMessageComposer } from '@olympus/api';

export class RequestUpcomingEventsComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
