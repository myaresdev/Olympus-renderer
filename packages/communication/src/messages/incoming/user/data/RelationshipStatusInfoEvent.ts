import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { RelationshipStatusInfoMessageParser } from '../../../parser';

export class RelationshipStatusInfoEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, RelationshipStatusInfoMessageParser);
    }

    public getParser(): RelationshipStatusInfoMessageParser
    {
        return this.parser as RelationshipStatusInfoMessageParser;
    }
}
