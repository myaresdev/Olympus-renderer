import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BattlePassAdminParser } from '../../parser';

export class BattlePassAdminEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BattlePassAdminParser);
    }

    public getParser(): BattlePassAdminParser
    {
        return this.parser as BattlePassAdminParser;
    }
}
