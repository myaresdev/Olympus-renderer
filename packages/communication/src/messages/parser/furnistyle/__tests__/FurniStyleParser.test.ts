import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { FurniStyleParser } from '../FurniStyleParser';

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

describe('FurniStyleParser', () =>
{
    it('reads a list of item styles in wire order', () =>
    {
        const w = new BinaryWriter();
        w.writeInt(2);
        w.writeInt(361); w.writeInt(40); w.writeInt(100); w.writeInt(0); w.writeInt(0); w.writeInt(-1);
        w.writeInt(362); w.writeInt(100); w.writeInt(150); w.writeInt(-25); w.writeInt(10); w.writeInt(0xff8800);

        const parser = new FurniStyleParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any);

        expect(parser.styles).toEqual([
            { itemId: 361, alpha: 40, scale: 100, offsetX: 0, offsetY: 0, tint: -1 },
            { itemId: 362, alpha: 100, scale: 150, offsetX: -25, offsetY: 10, tint: 0xff8800 }
        ]);
    });

    it('flush clears the previous list', () =>
    {
        const parser = new FurniStyleParser();
        parser.flush();
        const w = new BinaryWriter();
        w.writeInt(0);
        parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any);
        expect(parser.styles).toEqual([]);
    });
});
