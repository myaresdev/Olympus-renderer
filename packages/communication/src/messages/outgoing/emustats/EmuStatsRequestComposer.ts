import { IMessageComposer } from '@olympus/api';

export class EmuStatsRequestComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
