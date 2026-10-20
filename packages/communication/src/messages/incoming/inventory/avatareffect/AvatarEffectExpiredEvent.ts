import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { AvatarEffectExpiredParser } from '../../../parser';

export class AvatarEffectExpiredEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, AvatarEffectExpiredParser);
    }

    public getParser(): AvatarEffectExpiredParser
    {
        return this.parser as AvatarEffectExpiredParser;
    }
}
