import { IMessageDataWrapper } from '@olympus/api';
import { describe, expect, it } from 'vitest';
import { SnowWarGameTokensMessageParser } from '../../catalog/SnowWarGameTokensMessageParser';
import { Game2UserBlockedMessageParser } from '../directory/Game2UserBlockedMessageParser';
import { Game2GroupLeaderboardParser } from './Game2GroupLeaderboardParser';
import { Game2LeaderboardParser } from './Game2LeaderboardParser';
import { Game2WeeklyGroupLeaderboardParser } from './Game2WeeklyGroupLeaderboardParser';

const wrapperOf = (values: (number | string)[]): IMessageDataWrapper =>
{
    let index = 0;

    return {
        readInt: () => values[index++] as number,
        readString: () => values[index++] as string,
    } as IMessageDataWrapper;
};

// Same field order the plugin composers write (SnowStorm*LeaderboardComposer).
const entry = [ 7, 120, 3, 'object1', 'hd-180-1', 'M' ];
const row = [[ 7, 120, 3, 'object1', 'hd-180-1', 'M' ]];
const rows = (leaderboard: { userId: number, score: number, rank: number, name: string, figure: string, gender: string }[]) =>
    leaderboard.map(item => [ item.userId, item.score, item.rank, item.name, item.figure, item.gender ]);

describe('Game2 leaderboard parsers', () =>
{
    it('reads the all-time list and its footer', () =>
    {
        const parser = new Game2LeaderboardParser();
        parser.flush();

        expect(parser.parse(wrapperOf([ 1, ...entry, 19, 0 ]))).toBe(true);
        expect(rows(parser.leaderboard)).toEqual(row);
        expect(parser.totalListSize).toBe(19);
        expect(parser.gameTypeId).toBe(0);
    });

    it('reads the favourite group after the all-time group list', () =>
    {
        const parser = new Game2GroupLeaderboardParser();
        parser.flush();

        expect(parser.parse(wrapperOf([ 1, ...entry, 4, 0, 12 ]))).toBe(true);
        expect(rows(parser.leaderboard)).toEqual(row);
        expect(parser.totalListSize).toBe(4);
        expect(parser.favouriteGroupId).toBe(12);
    });

    it('reads the week header before the weekly group list', () =>
    {
        const parser = new Game2WeeklyGroupLeaderboardParser();
        parser.flush();

        expect(parser.parse(wrapperOf([ 2026, 47, 3, 1, 345, 1, ...entry, 4, 0, 12 ]))).toBe(true);
        expect([ parser.year, parser.week, parser.maxOffset, parser.currentOffset, parser.minutesUntilReset ])
            .toEqual([ 2026, 47, 3, 1, 345 ]);
        expect(rows(parser.leaderboard)).toEqual(row);
        expect(parser.favouriteGroupId).toBe(12);
    });

    it('drops the previous list on flush', () =>
    {
        const parser = new Game2LeaderboardParser();
        parser.flush();
        parser.parse(wrapperOf([ 1, ...entry, 19, 0 ]));
        parser.flush();

        expect(parser.parse(wrapperOf([ 0, 0, 0 ]))).toBe(true);
        expect(parser.leaderboard).toEqual([]);
    });
});

describe('SnowStorm game tokens and leave block', () =>
{
    it('reads every token offer', () =>
    {
        const parser = new SnowWarGameTokensMessageParser();
        parser.flush();

        expect(parser.parse(wrapperOf([ 2, 1, 'GET_SNOWWAR_TOKENS', 10, 0, 0, 2, 'GET_SNOWWAR_TOKENS2', 0, 80, 5 ]))).toBe(true);
        expect(parser.offers.map(offer => [ offer.offerId, offer.localizationId, offer.priceInCredits, offer.priceInActivityPoints, offer.activityPointType ]))
            .toEqual([[ 1, 'GET_SNOWWAR_TOKENS', 10, 0, 0 ], [ 2, 'GET_SNOWWAR_TOKENS2', 0, 80, 5 ]]);
    });

    it('reads the block length in seconds', () =>
    {
        const parser = new Game2UserBlockedMessageParser();
        parser.flush();

        expect(parser.parse(wrapperOf([ 180 ]))).toBe(true);
        expect(parser.playerBlockLength).toBe(180);
    });
});
