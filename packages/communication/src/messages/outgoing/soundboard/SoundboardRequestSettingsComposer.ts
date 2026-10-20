import { IMessageComposer } from '@olympus/api';

export class SoundboardRequestSettingsComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }

    public dispose(): void { return; }
}
