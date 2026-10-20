import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { WelcomeGiftChangeEmailResultParser } from '../../parser';

export class WelcomeGiftChangeEmailResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WelcomeGiftChangeEmailResultParser);
    }

    public getParser(): WelcomeGiftChangeEmailResultParser
    {
        return this.parser as WelcomeGiftChangeEmailResultParser;
    }
}
