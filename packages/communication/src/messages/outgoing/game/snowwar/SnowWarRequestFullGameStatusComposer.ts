import { IMessageComposer } from '@olympus/api';

export class SnowWarRequestFullGameStatusComposer implements IMessageComposer<[]>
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
