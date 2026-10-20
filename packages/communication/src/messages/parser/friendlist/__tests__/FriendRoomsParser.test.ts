import { describe, expect, it } from 'vitest';
import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { FriendRoomsParser } from '../FriendRoomsParser';

class TestWrapper
{
    constructor(private reader: BinaryReader) {}
    readByte() { return this.reader.readByte(); }
    readShort() { return this.reader.readShort(); }
    readInt() { return this.reader.readInt(); }
    readString() { const len = this.reader.readShort(); return this.reader.readBytes(len).toString(); }
    header = 0;
    get bytesAvailable() { return this.reader.remaining() > 0; }
}

describe('FriendRoomsParser', () =>
{
    it('parses rooms with their friend ids', () =>
    {
        const w = new BinaryWriter();
        w.writeInt(2);
        w.writeInt(7); w.writeString('Piscina'); w.writeString('MyAres'); w.writeInt(3); w.writeInt(25); w.writeInt(2); w.writeInt(10); w.writeInt(11);
        w.writeInt(9); w.writeString('Hall'); w.writeString('prova'); w.writeInt(1); w.writeInt(50); w.writeInt(0);

        const parser = new FriendRoomsParser();
        parser.flush();
        expect(parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any)).toBe(true);

        expect(parser.rooms).toHaveLength(2);
        expect(parser.rooms[0].roomId).toBe(7);
        expect(parser.rooms[0].roomName).toBe('Piscina');
        expect(parser.rooms[0].ownerName).toBe('MyAres');
        expect(parser.rooms[0].userCount).toBe(3);
        expect(parser.rooms[0].maxUserCount).toBe(25);
        expect(parser.rooms[0].friendIds).toEqual([ 10, 11 ]);
        expect(parser.rooms[1].roomId).toBe(9);
        expect(parser.rooms[1].friendIds).toEqual([]);
    });

    it('flush empties the previous rooms', () =>
    {
        const w = new BinaryWriter();
        w.writeInt(0);
        const parser = new FriendRoomsParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(w.getBuffer())) as any);
        expect(parser.rooms).toEqual([]);
    });
});
