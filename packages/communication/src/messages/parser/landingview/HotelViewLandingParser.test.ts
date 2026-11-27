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

const writeLanding = (withScales: boolean, withAvatar = false, withLayout = false, withSchedule = false, withCount = false) =>
{
    const writer = new BinaryWriter();
    writer.writeByte(1);
    writer.writeString('#27afcf'); writer.writeString('left.png'); writer.writeString('right.png'); writer.writeString('');
    writer.writeInt(0);
    writer.writeByte(0); writer.writeString('latest_registered'); writer.writeInt(0);
    writer.writeInt(0);
    [ 10, 20, 30, 40, 50, 60, 70, 80 ].forEach((value) => writer.writeInt(value));
    if(withScales) [ 150, 75, 100 ].forEach((value) => writer.writeInt(value));
    if(withAvatar)
    {
        [ 120, 900, 130, 4 ].forEach((value) => writer.writeInt(value));
        writer.writeString('dance2');
    }
    if(withLayout) writer.writeString('[{"x":1}]');
    if(withSchedule)
    {
        writer.writeString('[{"from":"21:00","to":"06:00","background":"#0b1c3d"}]');
        writer.writeInt(1761300000);
        writer.writeString('Europe/Rome');
    }
    if(withCount) writer.writeInt(5);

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
        expect(data.slice(-11, -8)).toEqual([ 150, 75, 100 ]);
        expect(data.slice(0, 4)).toEqual([ '#27afcf', 'left.png', 'right.png', '' ]);
    });

    it('reads the own avatar layer appended after the scales and sends it back last', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        expect(parser.parse(new TestWrapper(new BinaryReader(writeLanding(true, true).getBuffer())) as any)).toBe(true);
        expect(parser.scene).toMatchObject({ avatarX: 120, avatarY: 900, avatarScale: 130, avatarDirection: 4, avatarAnimation: 'dance2' });

        const data = new HotelViewLandingSaveSceneComposer(parser.scene).getMessageArray();
        expect(data.slice(-8, -3)).toEqual([ 120, 900, 130, 4, 'dance2' ]);
        expect(parser.scene.hallOfFameLayout).toBe('');
    });

    it('reads the Hall of Fame layout appended last and sends it back last', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(writeLanding(true, true, true).getBuffer())) as any);
        expect(parser.scene.hallOfFameLayout).toBe('[{"x":1}]');
        expect(new HotelViewLandingSaveSceneComposer(parser.scene).getMessageArray().at(-3)).toBe('[{"x":1}]');
        expect(parser.scene.backgroundSchedule).toBe('');
        expect(parser.clock).toEqual({ seconds: 0, timeZone: '' });
    });

    it('reads the background schedule and the hotel clock appended last, sending only the schedule back', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(writeLanding(true, true, true, true).getBuffer())) as any);
        expect(parser.scene.backgroundSchedule).toBe('[{"from":"21:00","to":"06:00","background":"#0b1c3d"}]');
        expect(parser.clock).toEqual({ seconds: 1761300000, timeZone: 'Europe/Rome' });
        expect(new HotelViewLandingSaveSceneComposer(parser.scene).getMessageArray().at(-2)).toBe('[{"from":"21:00","to":"06:00","background":"#0b1c3d"}]');
        expect(parser.scene.hallOfFameCount).toBe(10);
    });

    it('reads the Hall of Fame size appended after the clock and sends it back last', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(writeLanding(true, true, true, true, true).getBuffer())) as any);
        expect(parser.scene.hallOfFameCount).toBe(5);
        expect(parser.clock).toEqual({ seconds: 1761300000, timeZone: 'Europe/Rome' });
        expect(new HotelViewLandingSaveSceneComposer(parser.scene).getMessageArray().at(-1)).toBe(5);
    });

    it('keeps the avatar where it always was when an older plugin sends no layer', () =>
    {
        const parser = new HotelViewLandingParser();
        parser.flush();
        parser.parse(new TestWrapper(new BinaryReader(writeLanding(true).getBuffer())) as any);
        expect(parser.scene).toMatchObject({ avatarX: -1, avatarY: -1, avatarScale: 100, avatarDirection: 2, avatarAnimation: '' });
    });
});
