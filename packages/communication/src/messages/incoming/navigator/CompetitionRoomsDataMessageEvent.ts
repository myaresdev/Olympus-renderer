import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CompetitionRoomsDataMessageParser } from '../../parser';

export class CompetitionRoomsDataMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CompetitionRoomsDataMessageParser);
    }

    public getParser(): CompetitionRoomsDataMessageParser
    {
        return this.parser as CompetitionRoomsDataMessageParser;
    }
}
