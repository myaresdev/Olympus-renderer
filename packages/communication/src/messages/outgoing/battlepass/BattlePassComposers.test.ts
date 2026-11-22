import { describe, expect, it } from 'vitest';
import { ClaimBattlePassTierComposer } from './ClaimBattlePassTierComposer';
import { RequestBattlePassAdminComposer } from './RequestBattlePassAdminComposer';
import { SaveBattlePassSeasonComposer } from './SaveBattlePassSeasonComposer';
import { SaveBattlePassTasksComposer } from './SaveBattlePassTasksComposer';
import { SaveBattlePassTiersComposer } from './SaveBattlePassTiersComposer';

describe('Battle pass composers', () =>
{
    it('names the track of the claimed reward', () =>
    {
        expect(new ClaimBattlePassTierComposer(4).getMessageArray()).toEqual([ 4, 0 ]);
        expect(new ClaimBattlePassTierComposer(4, true).getMessageArray()).toEqual([ 4, 1 ]);
    });

    it('asks for the editor data with an empty packet', () =>
    {
        expect(new RequestBattlePassAdminComposer().getMessageArray()).toEqual([]);
    });

    it('keeps the season wire order', () =>
    {
        expect(new SaveBattlePassSeasonComposer({ id: 0, name: 'Stagione 2', description: 'Nuova', startsAt: 100, endsAt: 200 }).getMessageArray())
            .toEqual([ 0, 'Stagione 2', 'Nuova', 100, 200 ]);
    });

    it('flattens the reward list after the season id and the count', () =>
    {
        expect(new SaveBattlePassTiersComposer(3, [
            { id: 11, level: 1, premium: false, xpRequired: 400, rewardType: 'credits', amount: 100, pointsType: 0, data: '' },
            { id: 0, level: 1, premium: true, xpRequired: 400, rewardType: 'badge', amount: 1, pointsType: 0, data: 'ACH_Test1' }
        ]).getMessageArray()).toEqual([
            3, 2,
            11, 1, 0, 400, 'credits', 100, 0, '',
            0, 1, 1, 400, 'badge', 1, 0, 'ACH_Test1'
        ]);
    });

    it('flattens every task with its levels', () =>
    {
        expect(new SaveBattlePassTasksComposer(3, [
            { id: 21, type: 'chat', title: 'Fatti sentire', description: 'Scrivi in chat.', levels: [ { goal: 10, points: 50 }, { goal: 50, points: 100 } ] },
            { id: 0, type: 'wave', title: 'Saluta', description: '', levels: [] }
        ]).getMessageArray()).toEqual([
            3, 2,
            21, 'chat', 'Fatti sentire', 'Scrivi in chat.', 2, 10, 50, 50, 100,
            0, 'wave', 'Saluta', '', 0
        ]);
    });
});
