import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BattlePassParser } from '../../parser';

export class BattlePassEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BattlePassParser);
    }

    public getParser(): BattlePassParser
    {
        return this.parser as BattlePassParser;
    }
}
