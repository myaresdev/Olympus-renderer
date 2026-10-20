import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

export class SnowWarRejoinPreviousRoomParser implements IMessageParser
{
    public flush(): boolean
    {
        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        return true;
    }
}
