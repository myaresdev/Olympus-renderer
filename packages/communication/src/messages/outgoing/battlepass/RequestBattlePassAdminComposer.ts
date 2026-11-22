import { IMessageComposer } from '@olympus/api';

export class RequestBattlePassAdminComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
