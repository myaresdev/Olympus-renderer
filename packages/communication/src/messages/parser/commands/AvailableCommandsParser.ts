import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

export class AvailableCommandsParser implements IMessageParser
{
    private _commands: { key: string; description: string; aliases: string[] }[];

    public flush(): boolean
    {
        this._commands = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._commands = [];

        const count = wrapper.readInt();

        for(let i = 0; i < count; i++)
        {
            this._commands.push({
                key: wrapper.readString(),
                description: wrapper.readString(),
                aliases: []
            });
        }

        // A plugin jar older than the aliases ends the packet after the pairs.
        if(!wrapper.bytesAvailable) return true;

        for(const command of this._commands)
        {
            const aliasCount = wrapper.readInt();

            for(let i = 0; i < aliasCount; i++) command.aliases.push(wrapper.readString());
        }

        return true;
    }

    public get commands(): { key: string; description: string; aliases: string[] }[]
    {
        return this._commands;
    }
}