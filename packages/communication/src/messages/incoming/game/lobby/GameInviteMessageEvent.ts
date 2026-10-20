import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GameInviteMessageParser } from '../../../parser';

export class GameInviteMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GameInviteMessageParser);
    }

    public getParser(): GameInviteMessageParser
    {
        return this.parser as GameInviteMessageParser;
    }
}
