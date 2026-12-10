import { IMessageComposer } from '@olympus/api';

/* A text from a plugin's client module to the plugin itself, named by the module id. */
export class PluginUiSendComposer implements IMessageComposer<ConstructorParameters<typeof PluginUiSendComposer>>
{
    private _data: ConstructorParameters<typeof PluginUiSendComposer>;

    constructor(moduleId: string, text: string)
    {
        this._data = [ moduleId, text ];
    }

    public getMessageArray()
    {
        return this._data;
    }

    public dispose(): void
    {
        return;
    }
}
