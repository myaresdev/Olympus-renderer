import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

/**
 * One file of an interface that belongs to an emulator plugin: its entry script or one of its
 * pictures. The plugin jar carries them and the Olympus UI plugin sends them over the game socket,
 * base64 in pieces a packet string can hold.
 */
export class PluginUiFileParser implements IMessageParser
{
    private _moduleId: string;
    private _name: string;
    private _contentType: string;
    private _base64: string;

    public flush(): boolean
    {
        this._moduleId = '';
        this._name = '';
        this._contentType = '';
        this._base64 = '';

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._moduleId = wrapper.readString();
        this._name = wrapper.readString();
        this._contentType = wrapper.readString();

        const chunks: string[] = [];

        for(let count = wrapper.readInt(); count > 0; count--) chunks.push(wrapper.readString());

        this._base64 = chunks.join('');

        return true;
    }

    public get moduleId(): string
    {
        return this._moduleId;
    }

    public get name(): string
    {
        return this._name;
    }

    public get contentType(): string
    {
        return this._contentType;
    }

    public get base64(): string
    {
        return this._base64;
    }
}
