import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { FriendRoomsParser } from '../../parser';

export class FriendRoomsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, FriendRoomsParser);
    }

    public getParser(): FriendRoomsParser
    {
        return this.parser as FriendRoomsParser;
    }
}
