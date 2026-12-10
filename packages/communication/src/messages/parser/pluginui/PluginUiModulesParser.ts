import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

export interface PluginUiModuleInfo
{
    id: string;
    // The version of the client API the module was written for.
    api: number;
    // The file to run, one of those that came before this list.
    entry: string;
    fileCount: number;
}

/** The plugin interfaces to run. It comes after their files: an empty list means no plugin has one. */
export class PluginUiModulesParser implements IMessageParser
{
    private _modules: PluginUiModuleInfo[];

    public flush(): boolean
    {
        this._modules = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        const modules: PluginUiModuleInfo[] = [];

        for(let count = wrapper.readInt(); count > 0; count--)
        {
            modules.push({
                id: wrapper.readString(),
                api: wrapper.readInt(),
                entry: wrapper.readString(),
                fileCount: wrapper.readInt()
            });
        }

        this._modules = modules;

        return true;
    }

    public get modules(): PluginUiModuleInfo[]
    {
        return this._modules;
    }
}
