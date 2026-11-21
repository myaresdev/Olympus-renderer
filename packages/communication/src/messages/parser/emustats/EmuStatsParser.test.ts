import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { EvaWireDataWrapper } from '../../../codec/evawire/EvaWireDataWrapper';
import { EmuStatsParser } from './EmuStatsParser';

describe('EmuStatsParser', () =>
{
    const parse = (writer: BinaryWriter) =>
    {
        const parser = new EmuStatsParser();

        parser.flush();
        parser.parse(new EvaWireDataWrapper(0, new BinaryReader(writer.getBuffer())));

        return parser.data;
    };

    it('reads the snapshot in the order the plugin writes it', () =>
    {
        const writer = new BinaryWriter();

        writer.writeByte(1);
        for(let value = 1; value <= 21; value++) writer.writeInt(value);
        writer.writeByte(1);
        for(let value = 22; value <= 25; value++) writer.writeInt(value);

        writer.writeInt(1);
        writer.writeInt(100);
        writer.writeInt(101);
        writer.writeInt(102);

        writer.writeInt(1);
        writer.writeInt(200);
        writer.writeString('TestUser');
        writer.writeString('Owner');
        writer.writeInt(201);
        writer.writeInt(202);

        writer.writeInt(1);
        writer.writeInt(300);
        writer.writeString('Caffè');
        writer.writeInt(301);
        writer.writeInt(302);

        writer.writeInt(500);
        writer.writeInt(1);
        writer.writeInt(300);
        writer.writeString('Caffè');
        writer.writeInt(400);
        writer.writeByte(1);

        expect(parse(writer)).toEqual({
            serverTimeSeconds: 1,
            uptimeSeconds: 2,
            memoryUsedMb: 3,
            memoryMaxMb: 4,
            memoryAllocatedMb: 5,
            cpuLoadPermille: 6,
            threads: 7,
            players: 8,
            peakPlayers: 9,
            loadedRooms: 10,
            sessions: 11,
            peakSessions: 12,
            poolActive: 13,
            poolIdle: 14,
            poolTotal: 15,
            poolWaiting: 16,
            poolMax: 17,
            schedulerQueued: 18,
            schedulerActive: 19,
            schedulerPoolSize: 20,
            schedulerCompleted: 21,
            schedulerRunning: true,
            gcCollections: 22,
            gcTimeMs: 23,
            gcCollectionsSinceLastSample: 24,
            gcTimeSinceLastSampleMs: 25,
            memoryHistory: [ { timestampSeconds: 100, usedMb: 101, maxMb: 102 } ],
            users: [ { id: 200, username: 'TestUser', rank: 'Owner', credits: 201, roomId: 202 } ],
            rooms: [ { roomId: 300, name: 'Caffè', players: 301, items: 302 } ],
            wiredCapPerSecond: 500,
            wired: [ { roomId: 300, name: 'Caffè', stacksPerSecond: 400, heavy: true } ]
        });
    });

    it('has no data when the emulator refuses', () =>
    {
        const writer = new BinaryWriter();

        writer.writeByte(0);

        expect(parse(writer)).toBeNull();
    });
});
