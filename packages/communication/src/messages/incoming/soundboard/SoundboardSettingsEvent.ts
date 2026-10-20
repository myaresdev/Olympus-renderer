import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SoundboardSettingsParser } from '../../parser';

export class SoundboardSettingsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SoundboardSettingsParser);
    }

    public getParser(): SoundboardSettingsParser
    {
        return this.parser as SoundboardSettingsParser;
    }
}
