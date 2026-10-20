import { IMessageComposer } from '@olympus/api';

export class RequestBattlePassComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
