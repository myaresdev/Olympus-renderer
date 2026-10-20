import { IMessageComposer } from '@olympus/api';

export class WiredRoomSettingsRequestComposer implements IMessageComposer<[]>
{
    public getMessageArray(): []
    {
        return [];
    }

    public dispose(): void
    {
        return;
    }
}
