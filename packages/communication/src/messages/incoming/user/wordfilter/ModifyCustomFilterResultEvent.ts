import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { ModifyCustomFilterResultParser } from '../../../parser';

export class ModifyCustomFilterResultEvent extends MessageEvent implements IMessageEvent
{
    /** The word could not be added or removed (already listed, empty, list full). */
    public static FAILED: number = 0;
    public static ADDED: number = 1;
    public static REMOVED: number = 3;

    constructor(callBack: Function)
    {
        super(callBack, ModifyCustomFilterResultParser);
    }

    public getParser(): ModifyCustomFilterResultParser
    {
        return this.parser as ModifyCustomFilterResultParser;
    }
}
