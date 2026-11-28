import { IMessageComposer } from '@olympus/api';

export class ReceptionImagesRequestComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
