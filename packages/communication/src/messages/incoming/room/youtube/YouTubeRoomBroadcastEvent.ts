import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { YouTubeRoomBroadcastParser } from '../../../parser';

export class YouTubeRoomBroadcastEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, YouTubeRoomBroadcastParser);
    }

    public getParser(): YouTubeRoomBroadcastParser
    {
        return this.parser as YouTubeRoomBroadcastParser;
    }
}
