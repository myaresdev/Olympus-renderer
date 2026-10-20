import { IMessageComposer } from '@olympus/api';

export class WiredUserVariablesRequestComposer implements IMessageComposer<[]>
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
