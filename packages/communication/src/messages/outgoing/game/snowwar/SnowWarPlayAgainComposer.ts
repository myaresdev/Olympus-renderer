import { IMessageComposer } from '@olympus/api';

export class SnowWarPlayAgainComposer implements IMessageComposer<[]>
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
