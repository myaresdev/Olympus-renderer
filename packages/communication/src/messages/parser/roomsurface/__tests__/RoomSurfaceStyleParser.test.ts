import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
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

describe('RoomSurfaceStyleParser', () =>
{
    it('reads floor then wall, alpha then tint', () =>
    {
        const w = new BinaryWriter();
        w.writeInt(40); w.writeInt(-1); w.writeInt(100); w.writeInt(0x336699);

        const parser = new RoomSurfaceStyleParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any);

        expect(parser.style).toEqual({ floorAlpha: 40, floorTint: -1, wallAlpha: 100, wallTint: 0x336699 });
    });
});
