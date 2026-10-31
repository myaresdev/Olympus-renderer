import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CreditsChallengeParser } from '../../parser';

export class CreditsChallengeEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CreditsChallengeParser);
    }

    public getParser(): CreditsChallengeParser
    {
        return this.parser as CreditsChallengeParser;
    }
}
