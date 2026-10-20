import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { DiceValueMessageParser } from '../../../parser';

export class DiceValueMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, DiceValueMessageParser);
    }

    public getParser(): DiceValueMessageParser
    {
        return this.parser as DiceValueMessageParser;
    }
}
