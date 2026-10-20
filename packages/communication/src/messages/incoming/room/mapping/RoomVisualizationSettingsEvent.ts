import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { RoomVisualizationSettingsParser } from '../../../parser';

export class RoomVisualizationSettingsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, RoomVisualizationSettingsParser);
    }

    public getParser(): RoomVisualizationSettingsParser
    {
        return this.parser as RoomVisualizationSettingsParser;
    }
}
