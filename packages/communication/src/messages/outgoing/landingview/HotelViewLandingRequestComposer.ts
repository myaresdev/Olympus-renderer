import { IMessageComposer } from '@olympus/api';

export class HotelViewLandingRequestComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
