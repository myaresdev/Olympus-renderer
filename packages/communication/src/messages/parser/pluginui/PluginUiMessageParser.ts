import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

/** A text from an emulator plugin to its own client module. What it means is between the two of them. */
export class PluginUiMessageParser implements IMessageParser
{
    private _moduleId: string;
    private _text: string;

    public flush(): boolean
    {
        this._moduleId = '';
        this._text = '';

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._moduleId = wrapper.readString();
        this._text = wrapper.readString();

        return true;
    }

    public get moduleId(): string
    {
        return this._moduleId;
    }

    public get text(): string
    {
        return this._text;
    }
}
