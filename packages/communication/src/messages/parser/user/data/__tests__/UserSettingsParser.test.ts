import { describe, expect, it } from 'vitest';
import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { UserSettingsParser } from '../UserSettingsParser';

class TestWrapper
{
    constructor(private reader: BinaryReader) {}
    readByte() { return this.reader.readByte(); }
    readBytes(length: number) { return this.reader.readBytes(length); }
    readBoolean() { return this.reader.readByte() === 1; }
    readShort() { return this.reader.readShort(); }
    readInt() { return this.reader.readInt(); }
    readFloat() { return this.reader.readFloat(); }
    readDouble() { return this.reader.readDouble(); }
    readString() { const length = this.reader.readShort(); return this.reader.readBytes(length).toString(); }
    header = 0;
    get bytesAvailable() { return this.reader.remaining() > 0; }
}

const writeLegacySettings = (writer: BinaryWriter) =>
{
    writer.writeInt(10);
    writer.writeInt(20);
    writer.writeInt(30);
    writer.writeByte(1);
    writer.writeByte(0);
    writer.writeByte(1);
    writer.writeInt(12);
    writer.writeInt(4);
    writer.writeByte(1);
    writer.writeByte(0);
    writer.writeByte(1);
};

describe('UserSettingsParser Soundboard volume', () =>
{
    it('reads the optional trailing Soundboard volume', () =>
    {
        const writer = new BinaryWriter();
        writeLegacySettings(writer);
        writer.writeInt(40);

        const parser = new UserSettingsParser();
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.volumeSoundboard).toBe(40);
    });

    it('defaults the Soundboard volume for legacy packets and after flush', () =>
    {
        const writer = new BinaryWriter();
        writeLegacySettings(writer);

        const parser = new UserSettingsParser();
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.volumeSoundboard).toBe(80);

        parser.flush();
        expect(parser.volumeSoundboard).toBe(80);
    });
});

describe('UserSettingsParser trailing preferences', () =>
{
    it('reads the chat, online indicator and profile visibility preferences after the soundboard volume', () =>
    {
        const writer = new BinaryWriter();
        writeLegacySettings(writer);
        writer.writeInt(40);
        writer.writeByte(1);
        writer.writeInt(1);
        writer.writeInt(2);
        writer.writeInt(0);
        writer.writeInt(2);
        writer.writeByte(0);

        const parser = new UserSettingsParser();
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.wiredWhisperDisabled).toBe(true);
        expect(parser.chatMode).toBe(1);
        expect(parser.chatBubbleWidth).toBe(2);
        expect(parser.chatScrollSpeed).toBe(0);
        expect(parser.onlineIndicatorPreference).toBe(2);
        expect(parser.profileVisible).toBe(false);
    });

    it('keeps the official defaults when the server stops at the soundboard volume', () =>
    {
        const writer = new BinaryWriter();
        writeLegacySettings(writer);
        writer.writeInt(40);

        const parser = new UserSettingsParser();
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.wiredWhisperDisabled).toBe(false);
        expect(parser.chatMode).toBe(0);
        expect(parser.chatBubbleWidth).toBe(1);
        expect(parser.chatScrollSpeed).toBe(1);
        expect(parser.onlineIndicatorPreference).toBe(0);
        expect(parser.profileVisible).toBe(true);
    });
});
