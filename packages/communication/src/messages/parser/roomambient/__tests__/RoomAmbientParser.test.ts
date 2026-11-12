import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { SetRoomAmbientComposer } from '../../../outgoing/roomambient/SetRoomAmbientComposer';
import { RoomAmbientParser } from '../RoomAmbientParser';

class TestWrapper
{
    constructor(private reader: BinaryReader) {}
    readByte() { return this.reader.readByte(); }
    readBytes(n: number) { return this.reader.readBytes(n); }
    readBoolean() { return this.reader.readByte() === 1; }
    readShort() { return this.reader.readShort(); }
    readInt() { return this.reader.readInt(); }
    readFloat() { return this.reader.readFloat(); }
    readDouble() { return this.reader.readDouble(); }
    readString() { const len = this.reader.readShort(); return this.reader.readBytes(len).toString(); }
    header = 0;
    get bytesAvailable() { return this.reader.remaining() > 0; }
}

const parser = (ints: number[], clock?: { seconds: number; timeZone: string }) =>
{
    const w = new BinaryWriter();

    for(const value of ints) w.writeInt(value);

    if(clock)
    {
        w.writeInt(clock.seconds);
        w.writeString(clock.timeZone);
    }

    const parser = new RoomAmbientParser();
    parser.flush();
    parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any);

    return parser;
};

const parse = (ints: number[]) => parser(ints).ambient;

describe('RoomAmbientParser', () =>
{
    it('reads enabled, mode, the fixed grade, then minute + grade per keyframe', () =>
    {
        expect(parse([1, 1, 0xFFEEDD, 90, 110, 100, 2, 420, 0xFFC9A3, 95, 100, 100, 1320, 0x6E7FD1, 70, 85, 105])).toEqual({
            enabled: true,
            mode: 1,
            fixed: { color: 0xFFEEDD, brightness: 90, saturation: 110, contrast: 100 },
            keyframes: [
                { minute: 420, color: 0xFFC9A3, brightness: 95, saturation: 100, contrast: 100 },
                { minute: 1320, color: 0x6E7FD1, brightness: 70, saturation: 85, contrast: 105 }
            ]
        });
    });

    it('reads a disabled ambient without keyframes', () =>
    {
        expect(parse([0, 0, 0xFFFFFF, 100, 100, 100, 0])).toEqual({
            enabled: false,
            mode: 0,
            fixed: { color: 0xFFFFFF, brightness: 100, saturation: 100, contrast: 100 },
            keyframes: []
        });
    });

    it('round-trips what SetRoomAmbientComposer writes', () =>
    {
        const ambient = {
            enabled: true,
            mode: 1,
            fixed: { color: 0x112233, brightness: 80, saturation: 120, contrast: 90 },
            keyframes: [{ minute: 0, color: 0x445566, brightness: 60, saturation: 100, contrast: 100 }]
        };

        expect(parse(new SetRoomAmbientComposer(ambient).getMessageArray())).toEqual(ambient);
    });

    it('reads the hotel clock appended last, and none from a plugin that predates it', () =>
    {
        const ints = [1, 1, 0xFFEEDD, 90, 110, 100, 1, 420, 0xFFC9A3, 95, 100, 100];
        const stamped = parser(ints, { seconds: 1761300000, timeZone: 'Europe/Rome' });

        expect(stamped.clock).toEqual({ seconds: 1761300000, timeZone: 'Europe/Rome' });
        expect(stamped.ambient.keyframes).toHaveLength(1);
        expect(parser(ints).clock).toEqual({ seconds: 0, timeZone: '' });
    });
});
