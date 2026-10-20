import { IMessageComposer } from '@olympus/api';

export class HousekeepingGetDashboardComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
