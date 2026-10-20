import { IMessageComposer } from '@olympus/api';

export class RequestMessengerConversationsComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
