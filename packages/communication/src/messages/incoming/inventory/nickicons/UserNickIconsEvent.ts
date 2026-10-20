import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { UserNickIconsParser } from '../../../parser';

export class UserNickIconsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, UserNickIconsParser);
    }

    public getParser(): UserNickIconsParser
    {
        return this.parser as UserNickIconsParser;
    }
}
