import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../../OlympusMessages';
import { BadgeAdminPageEvent, BadgeAdminResultEvent } from '../../../incoming/inventory/badges';
import { IncomingHeader } from '../../../incoming/IncomingHeader';
import { BadgeAdminRequestComposer, BadgeAdminSetRarityComposer, BadgeAdminUploadComposer } from '../../../outgoing/inventory/badges';
import { OutgoingHeader } from '../../../outgoing/OutgoingHeader';
import { BadgeAdminPageParser } from './BadgeAdminPageParser';
import { BADGE_ADMIN_ACTION_RARITY, BADGE_ADMIN_ACTION_UPLOAD, BadgeAdminResultParser } from './BadgeAdminResultParser';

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

describe('badge manager packet contract', () =>
{
    it('uses the plugin headers and registers every request and response', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.BADGE_ADMIN_REQUEST).toBe(9380);
        expect(OutgoingHeader.BADGE_ADMIN_SET_RARITY).toBe(9381);
        expect(OutgoingHeader.BADGE_ADMIN_UPLOAD).toBe(9382);
        expect(IncomingHeader.BADGE_ADMIN_PAGE).toBe(9380);
        expect(IncomingHeader.BADGE_ADMIN_RESULT).toBe(9381);

        expect(messages.composers.get(9380)).toBe(BadgeAdminRequestComposer);
        expect(messages.composers.get(9381)).toBe(BadgeAdminSetRarityComposer);
        expect(messages.composers.get(9382)).toBe(BadgeAdminUploadComposer);
        expect(messages.events.get(9380)).toBe(BadgeAdminPageEvent);
        expect(messages.events.get(9381)).toBe(BadgeAdminResultEvent);
    });

    it('serializes the request bodies, the png as int length + raw bytes of the view only', () =>
    {
        expect(new BadgeAdminRequestComposer('login', 'manual', 2).getMessageArray()).toEqual([ 'login', 'manual', 2 ]);
        expect(new BadgeAdminSetRarityComposer('ADM', 'legendary').getMessageArray()).toEqual([ 'ADM', 'legendary' ]);
        expect(new BadgeAdminSetRarityComposer('ADM', '').getMessageArray()).toEqual([ 'ADM', '' ]);

        const backing = new Uint8Array([ 1, 0x89, 0x50, 0x4e, 0x47, 6 ]);
        const data = new BadgeAdminUploadComposer('EVT_2026', backing.subarray(1, 5)).getMessageArray();

        expect(data.slice(0, 2)).toEqual([ 'EVT_2026', 4 ]);
        expect(data[2]).toBeInstanceOf(ArrayBuffer);
        expect(Array.from(new Uint8Array(data[2] as ArrayBuffer))).toEqual([ 0x89, 0x50, 0x4e, 0x47 ]);
    });

    it('parses a page with the automatic and the manual rarity of every badge', () =>
    {
        const writer = new BinaryWriter();
        writer.writeString('adm'); writer.writeString('owned'); writer.writeInt(1); writer.writeInt(3); writer.writeInt(125); writer.writeByte(1);
        writer.writeInt(2);
        writer.writeString('ADM'); writer.writeInt(2); writer.writeString('mythical'); writer.writeString('legendary');
        writer.writeString('NEW'); writer.writeInt(0); writer.writeString(''); writer.writeString('');

        const parser = new BadgeAdminPageParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.data).toEqual({
            query: 'adm',
            filter: 'owned',
            page: 1,
            pages: 3,
            total: 125,
            uploadEnabled: true,
            entries: [
                { badgeCode: 'ADM', ownerCount: 2, autoRarity: 'mythical', manualRarity: 'legendary' },
                { badgeCode: 'NEW', ownerCount: 0, autoRarity: '', manualRarity: '' }
            ]
        });

        expect(parser.flush()).toBe(true);
        expect(parser.data.entries).toEqual([]);
    });

    it('parses a saved rarity and a refused upload', () =>
    {
        const ok = new BinaryWriter();
        ok.writeInt(BADGE_ADMIN_ACTION_RARITY); ok.writeByte(1); ok.writeString(''); ok.writeString(''); ok.writeString('ADM'); ok.writeString('epic');

        const parser = new BadgeAdminResultParser();
        expect(parser.parse(wrap(ok))).toBe(true);
        expect(parser.action).toBe(0);
        expect(parser.success).toBe(true);
        expect(parser.badgeCode).toBe('ADM');
        expect(parser.manualRarity).toBe('epic');

        const ko = new BinaryWriter();
        ko.writeInt(BADGE_ADMIN_ACTION_UPLOAD); ko.writeByte(0); ko.writeString('code_taken'); ko.writeString('A badge with this code already exists.');
        ko.writeString('ADM'); ko.writeString('');

        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(ko))).toBe(true);
        expect(parser.action).toBe(1);
        expect(parser.success).toBe(false);
        expect(parser.errorCode).toBe('code_taken');
        expect(parser.errorMessage).toBe('A badge with this code already exists.');
        expect(parser.manualRarity).toBe('');
    });
});
