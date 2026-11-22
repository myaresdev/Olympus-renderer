import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { EvaWireDataWrapper } from '../../../codec/evawire/EvaWireDataWrapper';
import { BattlePassAdminParser } from './BattlePassAdminParser';
import { BattlePassParser } from './BattlePassParser';

const wrap = (writer: BinaryWriter) => new EvaWireDataWrapper(0, new BinaryReader(writer.getBuffer()));

const writeBoolean = (writer: BinaryWriter, value: boolean) => writer.writeByte(value ? 1 : 0);

describe('BattlePassParser', () =>
{
    const parse = (writer: BinaryWriter) =>
    {
        const parser = new BattlePassParser();

        parser.flush();
        parser.parse(wrap(writer));

        return parser.state;
    };

    it('reads an empty state when no season is running', () =>
    {
        const writer = new BinaryWriter();

        writeBoolean(writer, false);

        expect(parse(writer)).toEqual({
            active: false, seasonId: 0, name: '', description: '', endsAt: 0, xp: 0, loginDays: 0, onlineMinutes: 0,
            xpPerLogin: 0, xpPerHour: 0, premium: false, tiers: [], tasks: []
        });
    });

    it('reads the season, both reward tracks and the tasks in the order BattlePassComposer writes them', () =>
    {
        const writer = new BinaryWriter();

        writeBoolean(writer, true);
        writer.writeInt(3);
        writer.writeString('Stagione 3');
        writer.writeString('Caffè e premi');
        writer.writeInt(2000);
        writer.writeInt(500);
        writer.writeInt(4);
        writer.writeInt(120);
        writer.writeInt(100);
        writer.writeInt(60);
        writeBoolean(writer, true);

        writer.writeInt(2);
        writer.writeInt(1);
        writeBoolean(writer, false);
        writer.writeInt(400);
        writer.writeString('credits');
        writer.writeInt(100);
        writer.writeInt(0);
        writer.writeString('');
        writeBoolean(writer, false);
        writeBoolean(writer, true);
        writer.writeInt(1);
        writeBoolean(writer, true);
        writer.writeInt(400);
        writer.writeString('points');
        writer.writeInt(5);
        writer.writeInt(5);
        writer.writeString('');
        writeBoolean(writer, true);
        writeBoolean(writer, false);

        writer.writeInt(1);
        writer.writeInt(21);
        writer.writeString('visit_rooms');
        writer.writeString('Esplora');
        writer.writeString('Entra in stanze diverse.');
        writer.writeInt(5);
        writer.writeInt(2);
        writer.writeInt(1);
        writer.writeInt(50);
        writer.writeInt(5);
        writer.writeInt(100);

        expect(parse(writer)).toEqual({
            active: true, seasonId: 3, name: 'Stagione 3', description: 'Caffè e premi', endsAt: 2000, xp: 500, loginDays: 4,
            onlineMinutes: 120, xpPerLogin: 100, xpPerHour: 60, premium: true,
            tiers: [
                { level: 1, premium: false, xpRequired: 400, rewardType: 'credits', amount: 100, pointsType: 0, data: '', claimable: false, claimed: true },
                { level: 1, premium: true, xpRequired: 400, rewardType: 'points', amount: 5, pointsType: 5, data: '', claimable: true, claimed: false }
            ],
            tasks: [
                { id: 21, type: 'visit_rooms', title: 'Esplora', description: 'Entra in stanze diverse.', progress: 5, levels: [ { goal: 1, points: 50 }, { goal: 5, points: 100 } ] }
            ]
        });
    });
});

describe('BattlePassAdminParser', () =>
{
    it('reads the outcome and every stored season in the order BattlePassAdminComposer writes them', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(BattlePassAdminParser.SAVED);
        writer.writeInt(1);
        writer.writeInt(3);
        writer.writeString('Stagione 3');
        writer.writeString('Caffè e premi');
        writer.writeInt(1000);
        writer.writeInt(2000);

        writer.writeInt(1);
        writer.writeInt(12);
        writer.writeInt(1);
        writeBoolean(writer, true);
        writer.writeInt(450);
        writer.writeString('furni');
        writer.writeInt(2);
        writer.writeInt(0);
        writer.writeString('throne');

        writer.writeInt(1);
        writer.writeInt(21);
        writer.writeString('chat');
        writer.writeString('Fatti sentire');
        writer.writeString('Scrivi in chat.');
        writer.writeInt(1);
        writer.writeInt(10);
        writer.writeInt(50);

        const parser = new BattlePassAdminParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.result).toBe(BattlePassAdminParser.SAVED);
        expect(parser.seasons).toEqual([
            {
                id: 3, name: 'Stagione 3', description: 'Caffè e premi', startsAt: 1000, endsAt: 2000,
                tiers: [ { id: 12, level: 1, premium: true, xpRequired: 450, rewardType: 'furni', amount: 2, pointsType: 0, data: 'throne' } ],
                tasks: [ { id: 21, type: 'chat', title: 'Fatti sentire', description: 'Scrivi in chat.', levels: [ { goal: 10, points: 50 } ] } ]
            }
        ]);
    });

    it('forgets the previous answer on flush', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(BattlePassAdminParser.REJECTED);
        writer.writeInt(0);

        const parser = new BattlePassAdminParser();

        parser.parse(wrap(writer));
        expect(parser.result).toBe(BattlePassAdminParser.REJECTED);

        parser.flush();
        expect(parser.result).toBe(BattlePassAdminParser.LOADED);
        expect(parser.seasons).toEqual([]);
    });
});
