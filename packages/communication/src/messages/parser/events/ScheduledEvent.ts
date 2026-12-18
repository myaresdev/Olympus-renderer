import { IMessageDataWrapper } from '@olympus/api';

export interface IScheduledEvent
{
    // unix seconds, always the start of an hour
    startsAt: number;
    title: string;
    hostId: number;
    hostName: string;
    hostFigure: string;
    roomId: number;
}

export const readScheduledEvent = (wrapper: IMessageDataWrapper): IScheduledEvent => ({
    startsAt: wrapper.readInt(),
    title: wrapper.readString(),
    hostId: wrapper.readInt(),
    hostName: wrapper.readString(),
    hostFigure: wrapper.readString(),
    roomId: wrapper.readInt()
});
