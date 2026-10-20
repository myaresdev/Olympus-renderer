import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CampaignCalendarDoorOpenedMessageParser } from '../../parser';

export class CampaignCalendarDoorOpenedMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CampaignCalendarDoorOpenedMessageParser);
    }

    public getParser(): CampaignCalendarDoorOpenedMessageParser
    {
        return this.parser as CampaignCalendarDoorOpenedMessageParser;
    }
}
