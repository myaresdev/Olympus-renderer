import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BadgeLeaderboardParser } from '../../../parser';

export class BadgeLeaderboardEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BadgeLeaderboardParser);
    }

    public getParser(): BadgeLeaderboardParser
    {
        return this.parser as BadgeLeaderboardParser;
    }
}
