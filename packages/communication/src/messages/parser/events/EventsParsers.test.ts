import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { EvaWireDataWrapper } from '../../../codec/evawire/EvaWireDataWrapper';
import { EventsScheduleParser } from './EventsScheduleParser';
import { UpcomingEventsParser } from './UpcomingEventsParser';

describe('events calendar parsers', () =>
{
    const wrap = (writer: BinaryWriter) => new EvaWireDataWrapper(0, new BinaryReader(writer.getBuffer()));

    const writeEvent = (writer: BinaryWriter, startsAt: number, title: string) =>
    {
        writer.writeInt(startsAt);
        writer.writeString(title);
        writer.writeInt(7);
        writer.writeString('Skeleton');
        writer.writeString('hd-180-1');
        writer.writeInt(42);
    };

    it('reads the day schedule in the order the plugin writes it', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(86400);
        writer.writeByte(1);
        writer.writeInt(3);
        writer.writeByte(0);
        writer.writeInt(2);
        writeEvent(writer, 90000, 'Bingo');
        writeEvent(writer, 93600, 'Maze');

        const parser = new EventsScheduleParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.from).toBe(86400);
        expect(parser.canManage).toBe(true);
        expect(parser.requestCount).toBe(3);
        expect(parser.hasRequested).toBe(false);
        expect(parser.events).toEqual([
            { startsAt: 90000, title: 'Bingo', hostId: 7, hostName: 'Skeleton', hostFigure: 'hd-180-1', roomId: 42 },
            { startsAt: 93600, title: 'Maze', hostId: 7, hostName: 'Skeleton', hostFigure: 'hd-180-1', roomId: 42 }
        ]);
    });

    it('reads the upcoming events with the server clock', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(91000);
        writer.writeInt(1);
        writeEvent(writer, 90000, 'Bingo');

        const parser = new UpcomingEventsParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.serverNow).toBe(91000);
        expect(parser.events).toHaveLength(1);
        expect(parser.events[0].roomId).toBe(42);
    });

    it('forgets the previous packet on flush', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(91000);
        writer.writeInt(1);
        writeEvent(writer, 90000, 'Bingo');

        const parser = new UpcomingEventsParser();

        parser.flush();
        parser.parse(wrap(writer));
        parser.flush();

        expect(parser.events).toEqual([]);
    });
});
