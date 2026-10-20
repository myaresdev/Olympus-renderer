import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarLobbyTeamsParser } from '../../../parser';

export class SnowWarLobbyTeamsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarLobbyTeamsParser);
    }

    public getParser(): SnowWarLobbyTeamsParser
    {
        return this.parser as SnowWarLobbyTeamsParser;
    }
}
