import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { HotLooksEvent } from '../../incoming/hotlooks';
import { GetHotLooksComposer } from '../../outgoing/hotlooks';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { RoomRemoveBackgroundComposer, RoomRemovePaintComposer, SetBuildUnderpassComposer } from '../../outgoing/room/furniture';
import { HotLooksParser } from './HotLooksParser';

class TestWrapper
{
    constructor(private reader: BinaryReader)
    {}
    readInt()
    {
        return this.reader.readInt();
    }
    readString()
    {
        const length = this.reader.readShort();

        return this.reader.readBytes(length).toString('utf8');
    }
    get bytesAvailable()
    {
        return this.reader.remaining() > 0;
    }
}

describe('hot looks and room paint packet contract', () =>
{
    it('uses the upstream headers and registers every request and response', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.ROOM_REMOVE_BACKGROUND).toBe(7020);
        expect(OutgoingHeader.ROOM_REMOVE_PAINT).toBe(7021);
        expect(OutgoingHeader.SET_BUILD_UNDERPASS).toBe(7022);
        expect(OutgoingHeader.GET_HOT_LOOKS).toBe(9360);
        expect(IncomingHeader.HOT_LOOKS).toBe(9360);

        expect(messages.composers.get(7020)).toBe(RoomRemoveBackgroundComposer);
        expect(messages.composers.get(7021)).toBe(RoomRemovePaintComposer);
        expect(messages.composers.get(7022)).toBe(SetBuildUnderpassComposer);
        expect(messages.composers.get(9360)).toBe(GetHotLooksComposer);
        expect(messages.events.get(9360)).toBe(HotLooksEvent);
    });

    it('serializes the request bodies', () =>
    {
        expect(new RoomRemoveBackgroundComposer().getMessageArray()).toEqual([]);
        expect(new RoomRemovePaintComposer('floor').getMessageArray()).toEqual([ 'floor' ]);
        expect(new SetBuildUnderpassComposer(true).getMessageArray()).toEqual([ true ]);
        expect(new GetHotLooksComposer().getMessageArray()).toEqual([ 20 ]);
        expect(new GetHotLooksComposer(5).getMessageArray()).toEqual([ 5 ]);
    });

    it('parses the hot looks as a counted list of gender and figure pairs', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(2);
        writer.writeString('M'); writer.writeString('hr-100-61.hd-180-1');
        writer.writeString('F'); writer.writeString('hr-515-45.hd-600-1');

        const parser = new HotLooksParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.hotLooks).toEqual([
            { gender: 'M', figureString: 'hr-100-61.hd-180-1' },
            { gender: 'F', figureString: 'hr-515-45.hd-600-1' }
        ]);
    });
});
