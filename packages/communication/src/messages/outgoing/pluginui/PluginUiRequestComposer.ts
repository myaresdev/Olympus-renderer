import { IMessageComposer } from '@olympus/api';

/* Asked once after login: the emulator answers with the files of every plugin interface, then their list. */
export class PluginUiRequestComposer implements IMessageComposer<[]>
{
    public getMessageArray(): [] { return []; }
    public dispose(): void { return; }
}
