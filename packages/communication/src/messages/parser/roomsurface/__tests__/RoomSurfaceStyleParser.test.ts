import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { SetRoomSurfaceStyleComposer } from '../../../outgoing/roomsurface/SetRoomSurfaceStyleComposer';
import { RoomSurfaceStyleParser } from '../RoomSurfaceStyleParser';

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

const parse = (ints: number[]) =>
{
    const w = new BinaryWriter();

    for(const value of ints) w.writeInt(value);

    const parser = new RoomSurfaceStyleParser();
    parser.flush();
    parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any);

    return parser.style;
};

describe('RoomSurfaceStyleParser', () =>
{
    it('reads floor then wall, alpha then tint, then the background colour', () =>
    {
        expect(parse([40, -1, 100, 0x336699, 0x87CEEB])).toEqual({ floorAlpha: 40, floorTint: -1, wallAlpha: 100, wallTint: 0x336699, backgroundColor: 0x87CEEB });
    });

    it('leaves the background on the stock black for a plugin that predates it', () =>
    {
        expect(parse([40, -1, 100, 0x336699])).toEqual({ floorAlpha: 40, floorTint: -1, wallAlpha: 100, wallTint: 0x336699, backgroundColor: -1 });
    });

    it('round-trips what SetRoomSurfaceStyleComposer writes', () =>
    {
        const style = { floorAlpha: 70, floorTint: 0x112233, wallAlpha: 90, wallTint: -1, backgroundColor: 0x203040 };

        expect(parse(new SetRoomSurfaceStyleComposer(style).getMessageArray())).toEqual(style);
    });
});
