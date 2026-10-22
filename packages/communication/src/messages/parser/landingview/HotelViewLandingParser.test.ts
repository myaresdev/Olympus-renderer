import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { HotelViewLandingSaveSceneComposer } from '../../outgoing/landingview/HotelViewLandingSaveSceneComposer';
import { HotelViewLandingParser } from './HotelViewLandingParser';

class TestWrapper
{
    constructor(private reader: BinaryReader)
    {}
    readInt()
    {
        return this.reader.readInt();
    }
    readBoolean()
    {
        return this.reader.readByte() === 1;
    }
    readString()
    {
        const length = this.reader.readShort(); return this.reader.readBytes(length).toString();
    }
    get bytesAvailable()
    {
        return this.reader.remaining() > 0;
    }
}

const writeLanding = (withScales: boolean) =>
{
    const writer = new BinaryWriter();
    writer.writeByte(1);
    writer.writeString('#27afcf'); writer.writeString('left.png'); writer.writeString('right.png'); writer.writeString('');
    writer.writeInt(0);
    writer.writeByte(0); writer.writeString('latest_registered'); writer.writeInt(0);
    writer.writeInt(0);
    [ 10, 20, 30, 40, 50, 60, 70, 80 ].forEach((value) => writer.writeInt(value));
    if(withScales) [ 150, 75, 100 ].forEach((value) => writer.writeInt(value));

    return writer;
};

describe('hotel view landing packet contract', () =>
{
    it('reads the artwork scales appended after the coordinates', () =>
    {
        const parser = new HotelViewLandingParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(new TestWrapper(new BinaryReader(writeLanding(true).getBuffer())) as any)).toBe(true);
        expect(parser.scene).toMatchObject({ leftX: 10, hallOfFameY: 80, leftScale: 150, rightScale: 75, drapeScale: 100 });
    });

    it('keeps the natural size when an older plugin sends no scales', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        expect(parser.parse(new TestWrapper(new BinaryReader(writeLanding(false).getBuffer())) as any)).toBe(true);
        expect(parser.scene).toMatchObject({ hallOfFameY: 80, leftScale: 100, rightScale: 100, drapeScale: 100 });
    });

    it('sends the scales last so an older plugin can ignore them', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(writeLanding(true).getBuffer())) as any);

        const data = new HotelViewLandingSaveSceneComposer(parser.scene).getMessageArray();
        expect(data.slice(-3)).toEqual([ 150, 75, 100 ]);
        expect(data.slice(0, 4)).toEqual([ '#27afcf', 'left.png', 'right.png', '' ]);
    });
});
