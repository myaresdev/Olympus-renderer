import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { UserCurrentBadgesParser } from '../../user/data/UserCurrentBadgesParser';
import { BadgesParser } from './BadgesParser';
import { readBadgeSlots } from './BadgeSlots';

class TestWrapper
{
    constructor(private reader: BinaryReader)
    {}
    readInt()
    {
        return this.reader.readInt();
    }
    readString()
    {
        const length = this.reader.readShort();

        return this.reader.readBytes(length).toString('utf8');
    }
}

const wrap = (writer: BinaryWriter) => new TestWrapper(new BinaryReader(writer.getBuffer())) as any;

const slotList = (pairs: [ number, string ][], writer = new BinaryWriter()) =>
{
    writer.writeInt(pairs.length);

    for(const [ slot, code ] of pairs)
    {
        writer.writeInt(slot);
        writer.writeString(code);
    }

    return writer;
};

describe('worn badges by slot', () =>
{
    it('puts every badge at its slot, whatever the order of arrival, and leaves the free slots empty', () =>
    {
        expect(readBadgeSlots(wrap(slotList([ [ 8, 'DUCK' ], [ 1, 'ADM' ], [ 4, 'ACH_Login1' ] ])))).toEqual([ 'ADM', '', '', 'ACH_Login1', '', '', '', 'DUCK' ]);
    });

    it('reads no worn badge as an empty list', () =>
    {
        expect(readBadgeSlots(wrap(slotList([])))).toEqual([]);
    });

    it('keeps a badge without a usable slot, in the first free place', () =>
    {
        expect(readBadgeSlots(wrap(slotList([ [ 2, 'B' ], [ 0, 'NOSLOT' ], [ 2, 'TWICE' ], [ 2000000000, 'FAR' ] ])))).toEqual([ 'NOSLOT', 'B', 'TWICE', 'FAR' ]);
    });

    it('gives the inventory its worn badges by slot', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(3);
        writer.writeInt(11); writer.writeString('ADM');
        writer.writeInt(12); writer.writeString('DUCK');
        writer.writeInt(13); writer.writeString('SPARE');
        slotList([ [ 3, 'DUCK' ], [ 1, 'ADM' ] ], writer);

        const parser = new BadgesParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.getAllBadgeCodes()).toEqual([ 'ADM', 'DUCK', 'SPARE' ]);
        expect(parser.getBadgeId('DUCK')).toBe(12);
        expect(parser.getActiveBadgeCodes()).toEqual([ 'ADM', '', 'DUCK' ]);
    });

    it('gives the badges another user wears by slot', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(42);
        slotList([ [ 2, 'DUCK' ], [ 5, 'ADM' ] ], writer);

        const parser = new UserCurrentBadgesParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.userId).toBe(42);
        expect(parser.badges).toEqual([ '', 'DUCK', '', '', 'ADM' ]);
    });
});
