import { IMessageComposer } from '@olympus/api';

export class GetRecyclerPrizesMessageComposer implements IMessageComposer<[]>
{
    public dispose(): void
    {}

    public getMessageArray(): []
    {
        return [];
    }
}
