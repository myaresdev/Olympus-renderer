import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../../OlympusMessages';
import { IncomingHeader } from '../../../incoming/IncomingHeader';
import { BadgeInfoEvent } from '../../../incoming/inventory/badges';
import { OfficialRoomsEvent } from '../../../incoming/navigator';
import { WiredEnvironmentEvent } from '../../../incoming/roomevents';
import { RoomQueueStatusEvent } from '../../../incoming/room/session';
import { HabboClubExtendConfirmMessageComposer } from '../../../outgoing/catalog';
import { GetBadgeInfoComposer } from '../../../outgoing/inventory/badges';
import { OutgoingHeader } from '../../../outgoing/OutgoingHeader';
import { BadgeInfoParser } from '../../inventory/badges';
import { OfficialRoomsParser } from '../../navigator';
import { OfficialRoomEntryData } from '../../navigator/utils';
import { WiredEnvironmentParser } from '../../roomevents';
import { RoomQueueSetData } from './RoomQueueSetData';
import { RoomQueueStatusParser } from './RoomQueueStatusParser';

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

describe('room queue, official rooms, wired environment, badge info and club extend packet contract', () =>
{
    it('uses the upstream headers and registers every request and response', () =>
    {
        const messages = new OlympusMessages();

        expect(IncomingHeader.ROOM_QUEUE_STATUS).toBe(2208);
        expect(IncomingHeader.OFFICIAL_ROOMS).toBe(438);
        expect(IncomingHeader.WIRED_ENVIRONMENT).toBe(347);
        expect(IncomingHeader.BADGE_INFO).toBe(3228);
        expect(IncomingHeader.PET_NEST_BREEDING_SUCCESS).toBe(2527);
        expect(OutgoingHeader.HABBO_CLUB_EXTEND_CONFIRM).toBe(352);
        expect(OutgoingHeader.GET_BADGE_INFO).toBe(2895);
        expect(OutgoingHeader.GET_OFFICIAL_ROOMS).toBe(1229);
        expect(OutgoingHeader.CHANGE_QUEUE).toBe(3093);

        expect(messages.events.get(2208)).toBe(RoomQueueStatusEvent);
        expect(messages.events.get(438)).toBe(OfficialRoomsEvent);
        expect(messages.events.get(347)).toBe(WiredEnvironmentEvent);
        expect(messages.events.get(3228)).toBe(BadgeInfoEvent);
        expect(messages.composers.get(352)).toBe(HabboClubExtendConfirmMessageComposer);
        expect(messages.composers.get(2895)).toBe(GetBadgeInfoComposer);
    });

    it('serializes the request bodies', () =>
    {
        expect(new HabboClubExtendConfirmMessageComposer().getMessageArray()).toEqual([]);
        expect(new GetBadgeInfoComposer('ACH_Login1').getMessageArray()).toEqual([ 'ACH_Login1' ]);
    });

    it('parses the room queue status as flat id plus queue sets', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(58);
        writer.writeInt(1);
        writer.writeString('visitors'); writer.writeInt(RoomQueueSetData.TARGET_VISITOR);
        writer.writeInt(2);
        writer.writeString(RoomQueueSetData.QUEUE_TYPE_CLUB); writer.writeInt(1);
        writer.writeString(RoomQueueSetData.QUEUE_TYPE_NORMAL); writer.writeInt(4);

        const parser = new RoomQueueStatusParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.flatId).toBe(58);
        expect(parser.activeTarget).toBe(RoomQueueSetData.TARGET_VISITOR);
        expect(parser.queueSets).toHaveLength(1);

        const set = parser.getQueueSet(RoomQueueSetData.TARGET_VISITOR);
        expect(set.name).toBe('visitors');
        expect(set.getQueueSize('c')).toBe(1);
        expect(set.getQueueSize('d')).toBe(4);
        expect(set.getQueueSize('x')).toBe(0);
        expect(parser.getQueueSet(99)).toBeNull();
    });

    it('parses the official rooms as entries, optional ad room and promoted block', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(2);
        writer.writeInt(0); writer.writeString('Stanze ufficiali'); writer.writeString('Le stanze dello staff');
        writer.writeInt(1); writer.writeString(''); writer.writeString('official_rooms');
        writer.writeInt(0); writer.writeInt(0); writer.writeInt(OfficialRoomEntryData.TYPE_FOLDER); writer.writeByte(1);
        writer.writeInt(1); writer.writeString('Tag'); writer.writeString('');
        writer.writeInt(0); writer.writeString(''); writer.writeString('');
        writer.writeInt(0); writer.writeInt(3); writer.writeInt(OfficialRoomEntryData.TYPE_TAG); writer.writeString('party');
        writer.writeInt(0);
        writer.writeInt(0);

        const parser = new OfficialRoomsParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.data.entries).toHaveLength(2);
        expect(parser.data.entries[0].type).toBe(OfficialRoomEntryData.TYPE_FOLDER);
        expect(parser.data.entries[0].popupCaption).toBe('Stanze ufficiali');
        expect(parser.data.entries[0].open).toBe(true);
        expect(parser.data.entries[1].type).toBe(OfficialRoomEntryData.TYPE_TAG);
        expect(parser.data.entries[1].tag).toBe('party');
        expect(parser.data.entries[1].userCount).toBe(3);
        expect(parser.adRoom).toBeNull();
        expect(parser.promotedRooms.entries).toHaveLength(0);
    });

    it('parses the wired environment with and without the achievement list', () =>
    {
        const full = new BinaryWriter();
        full.writeByte(1); full.writeInt(2); full.writeString('ACH_RoomEntry'); full.writeString('ACH_Login');

        const parser = new WiredEnvironmentParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(full))).toBe(true);
        expect(parser.hasClickUserWired).toBe(true);
        expect(parser.enabledAchievements).toEqual([ 'ACH_RoomEntry', 'ACH_Login' ]);

        const bare = new BinaryWriter();
        bare.writeByte(0);
        expect(parser.parse(wrap(bare))).toBe(true);
        expect(parser.hasClickUserWired).toBe(false);
        expect(parser.enabledAchievements).toEqual([]);
    });

    it('parses the badge info reply', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(12); writer.writeString('ACH_Login1'); writer.writeInt(340); writer.writeInt(2);

        const parser = new BadgeInfoParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.badgeId).toBe(12);
        expect(parser.badgeCode).toBe('ACH_Login1');
        expect(parser.ownerCount).toBe(340);
        expect(parser.badgeRarityId).toBe(2);
    });
});
