import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../../OlympusMessages';
import { BadgeLeaderboardEvent } from '../../../incoming/inventory/badges';
import { IncomingHeader } from '../../../incoming/IncomingHeader';
import { GetBadgeLeaderboardComposer } from '../../../outgoing/inventory/badges';
import { OutgoingHeader } from '../../../outgoing/OutgoingHeader';
import { BadgeLeaderboardParser } from './BadgeLeaderboardParser';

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

const writeEntry = (writer: BinaryWriter, userId: number, username: string, score: number, rank: number) =>
{
    writer.writeInt(userId);
    writer.writeString(username);
    writer.writeString(`hr-${ userId }`);
    writer.writeInt(score);
    writer.writeInt(rank);
};

const writeBoard = (writer: BinaryWriter, totalPlayers: number, entries: [number, string, number, number][], viewer?: [number, string, number, number]) =>
{
    writer.writeInt(totalPlayers);
    writer.writeInt(entries.length);
    for(const entry of entries) writeEntry(writer, ...entry);
    writer.writeByte(viewer ? 1 : 0);
    if(viewer) writeEntry(writer, ...viewer);
};

describe('badge leaderboard packet contract', () =>
{
    it('uses header 9370 both ways and registers the pair', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.GET_BADGE_LEADERBOARD).toBe(9370);
        expect(IncomingHeader.BADGE_LEADERBOARD).toBe(9370);
        expect(messages.composers.get(9370)).toBe(GetBadgeLeaderboardComposer);
        expect(messages.events.get(9370)).toBe(BadgeLeaderboardEvent);
        expect(new GetBadgeLeaderboardComposer().getMessageArray()).toEqual([]);
    });

    it('parses stats, thresholds and the eight boards with the optional viewer line', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(7);
        writer.writeInt(2);
        writer.writeString('ACH_1'); writer.writeInt(120); writer.writeString('common');
        writer.writeString('ONE'); writer.writeInt(1); writer.writeString('unique');
        for(const threshold of [ 51, 11, 4, 3, 2, 1 ]) writer.writeInt(threshold);

        writeBoard(writer, 40, [ [ 3, 'alpha', 90, 1 ], [ 7, 'me', 80, 2 ] ], [ 7, 'me', 80, 2 ]);
        writeBoard(writer, 12, [ [ 3, 'alpha', 500, 1 ] ]);
        for(let i = 0; i < 6; i++) writeBoard(writer, i, i ? [ [ 3, 'alpha', i, 1 ] ] : []);

        const parser = new BadgeLeaderboardParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);

        const data = parser.data;
        expect(data.viewerUserId).toBe(7);
        expect(data.badgeStats).toEqual([
            { badgeCode: 'ACH_1', ownerCount: 120, rarity: 'common' },
            { badgeCode: 'ONE', ownerCount: 1, rarity: 'unique' }
        ]);
        expect(data.thresholds).toEqual({ commonMinOwners: 51, rareMinOwners: 11, epicMinOwners: 4, legendaryMinOwners: 3, mythicalMinOwners: 2, uniqueOwners: 1 });
        expect(data.leaderboards.totalBadges.totalPlayers).toBe(40);
        expect(data.leaderboards.totalBadges.entries.map(e => e.username)).toEqual([ 'alpha', 'me' ]);
        expect(data.leaderboards.totalBadges.viewerEntry).toEqual({ userId: 7, username: 'me', figure: 'hr-7', score: 80, rank: 2 });
        expect(data.leaderboards.achievementLevel.viewerEntry).toBeUndefined();
        expect(data.leaderboards.achievementLevel.entries[0].score).toBe(500);
        expect(Object.keys(data.leaderboards.rarity)).toEqual([ 'common', 'rare', 'epic', 'legendary', 'mythical', 'unique' ]);
        expect(data.leaderboards.rarity.common.entries).toEqual([]);
        expect(data.leaderboards.rarity.unique.totalPlayers).toBe(5);

        expect(parser.flush()).toBe(true);
        expect(parser.data).toBeNull();
    });
});
