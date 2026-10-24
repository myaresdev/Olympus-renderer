import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { CustomBadgeResultEvent, CustomBadgesEvent, CustomBadgeTextsEvent } from '../../incoming/custombadges';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { CustomBadgeDeleteComposer, CustomBadgeSaveComposer, CustomBadgesRequestComposer, CustomBadgeTextsRequestComposer } from '../../outgoing/custombadges';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { CUSTOM_BADGE_ACTION_DELETE, CUSTOM_BADGE_ACTION_SAVE, CustomBadgeResultParser } from './CustomBadgeResultParser';
import { CustomBadgesParser } from './CustomBadgesParser';
import { CustomBadgeTextsParser } from './CustomBadgeTextsParser';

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
        const length = this.reader.readShort();

        return this.reader.readBytes(length).toString('utf8');
    }
    get bytesAvailable()
    {
        return this.reader.remaining() > 0;
    }
}

const wrap = (writer: BinaryWriter) => new TestWrapper(new BinaryReader(writer.getBuffer())) as any;

describe('custom badges packet contract', () =>
{
    it('uses the plugin headers and registers every request and response', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.CUSTOM_BADGES_REQUEST).toBe(9450);
        expect(OutgoingHeader.CUSTOM_BADGE_SAVE).toBe(9451);
        expect(OutgoingHeader.CUSTOM_BADGE_DELETE).toBe(9452);
        expect(OutgoingHeader.CUSTOM_BADGE_TEXTS_REQUEST).toBe(9453);
        expect(IncomingHeader.CUSTOM_BADGES).toBe(9450);
        expect(IncomingHeader.CUSTOM_BADGE_RESULT).toBe(9451);
        expect(IncomingHeader.CUSTOM_BADGE_TEXTS).toBe(9452);

        expect(messages.composers.get(9450)).toBe(CustomBadgesRequestComposer);
        expect(messages.composers.get(9451)).toBe(CustomBadgeSaveComposer);
        expect(messages.composers.get(9452)).toBe(CustomBadgeDeleteComposer);
        expect(messages.composers.get(9453)).toBe(CustomBadgeTextsRequestComposer);
        expect(messages.events.get(9450)).toBe(CustomBadgesEvent);
        expect(messages.events.get(9451)).toBe(CustomBadgeResultEvent);
        expect(messages.events.get(9452)).toBe(CustomBadgeTextsEvent);
    });

    it('serializes the request bodies, the png as int length + raw bytes', () =>
    {
        expect(new CustomBadgesRequestComposer().getMessageArray()).toEqual([]);
        expect(new CustomBadgeTextsRequestComposer().getMessageArray()).toEqual([]);
        expect(new CustomBadgeDeleteComposer('CUSTAB123-1').getMessageArray()).toEqual([ 'CUSTAB123-1' ]);

        const png = new Uint8Array([ 0x89, 0x50, 0x4e, 0x47 ]);
        const data = new CustomBadgeSaveComposer('', 'Nome', 'Desc', png).getMessageArray();

        expect(data.slice(0, 4)).toEqual([ '', 'Nome', 'Desc', 4 ]);
        expect(data[4]).toBeInstanceOf(ArrayBuffer);
        expect(Array.from(new Uint8Array(data[4] as ArrayBuffer))).toEqual([ 0x89, 0x50, 0x4e, 0x47 ]);
    });

    it('copies only the view of a subarray into the png payload', () =>
    {
        const backing = new Uint8Array([ 1, 2, 3, 4, 5, 6 ]);
        const data = new CustomBadgeSaveComposer('X', 'n', 'd', backing.subarray(2, 5)).getMessageArray();

        expect(data[3]).toBe(3);
        expect(Array.from(new Uint8Array(data[4] as ArrayBuffer))).toEqual([ 3, 4, 5 ]);
    });

    it('parses the badge list with its limits and prices', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(5); writer.writeInt(40960); writer.writeInt(50); writer.writeInt(0);
        writer.writeInt(2);
        writer.writeString('CUSTAAAAA-1'); writer.writeString('Primo'); writer.writeString('d1'); writer.writeInt(100); writer.writeInt(200);
        writer.writeString('CUSTBBBBB-2'); writer.writeString('Secondo'); writer.writeString(''); writer.writeInt(300); writer.writeInt(300);

        const parser = new CustomBadgesParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.max).toBe(5);
        expect(parser.maxBadgeSizeBytes).toBe(40960);
        expect(parser.price).toBe(50);
        expect(parser.currencyType).toBe(0);
        expect(parser.badges).toEqual([
            { badgeId: 'CUSTAAAAA-1', name: 'Primo', description: 'd1', dateCreated: 100, dateEdit: 200 },
            { badgeId: 'CUSTBBBBB-2', name: 'Secondo', description: '', dateCreated: 300, dateEdit: 300 }
        ]);
    });

    it('parses a successful save result with the badge and a failed delete without it', () =>
    {
        const ok = new BinaryWriter();
        ok.writeInt(CUSTOM_BADGE_ACTION_SAVE); ok.writeByte(1); ok.writeString(''); ok.writeString('');
        ok.writeString('CUSTAAAAA-1'); ok.writeString('Primo'); ok.writeString('d1'); ok.writeInt(100); ok.writeInt(100);

        const parser = new CustomBadgeResultParser();
        expect(parser.parse(wrap(ok))).toBe(true);
        expect(parser.action).toBe(0);
        expect(parser.success).toBe(true);
        expect(parser.badge.badgeId).toBe('CUSTAAAAA-1');

        const ko = new BinaryWriter();
        ko.writeInt(CUSTOM_BADGE_ACTION_DELETE); ko.writeByte(0); ko.writeString('not_found'); ko.writeString('Distintivo non trovato');
        ko.writeString(''); ko.writeString(''); ko.writeString(''); ko.writeInt(0); ko.writeInt(0);

        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(ko))).toBe(true);
        expect(parser.action).toBe(1);
        expect(parser.success).toBe(false);
        expect(parser.errorCode).toBe('not_found');
        expect(parser.errorMessage).toBe('Distintivo non trovato');
        expect(parser.badge.badgeId).toBe('');
    });

    it('parses the texts of every custom badge in the hotel', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(1);
        writer.writeString('CUSTAAAAA-1'); writer.writeString('Primo'); writer.writeString('d1');

        const parser = new CustomBadgeTextsParser();
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.texts).toEqual([ { badgeId: 'CUSTAAAAA-1', name: 'Primo', description: 'd1' } ]);
    });
});
