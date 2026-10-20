import { beforeEach, describe, expect, it, vi } from 'vitest';

const registered: any[] = [];
const dispatched: string[] = [];

vi.mock('@olympus/communication', () => ({
    GetCommunication: () => ({
        registerMessageEvent: (event: any) => registered.push(event),
        connection: { send: vi.fn() }
    }),
    GetHabboGroupBadgesMessageComposer: class {},
    RoomReadyMessageEvent: class { constructor(public callBack: any) {} },
    HabboGroupBadgesMessageEvent: class { constructor(public callBack: any) {} },
    GroupInformationEvent: class { constructor(public callBack: any) {} }
}));

vi.mock('@olympus/events', () => ({
    GetEventDispatcher: () => ({ dispatchEvent: (event: any) => dispatched.push(event.type) }),
    NitroEvent: class { constructor(public type: string) {} },
    NitroEventType: { GROUP_BADGES_UPDATED: 'group_badges_updated' }
}));

import { GroupInformationManager } from '../GroupInformationManager';

const handlerOf = (name: string) => registered.find(event => event.constructor.name === name).callBack;

describe('GroupInformationManager', () =>
{
    let manager: GroupInformationManager;

    beforeEach(() =>
    {
        registered.length = 0;
        dispatched.length = 0;
        manager = new GroupInformationManager();
        manager.init();
    });

    it('follows the badge carried by group information, which the room list never re-sends', () =>
    {
        handlerOf('HabboGroupBadgesMessageEvent')({ getParser: () => ({ badges: new Map([ [ 7, 'b0503Xs1234' ] ]) }) });
        expect(manager.getGroupBadge(7)).toBe('b0503Xs1234');
        expect(dispatched).toEqual([ 'group_badges_updated' ]);

        handlerOf('GroupInformationEvent')({ getParser: () => ({ id: 7, badge: 'b1204Xs5678' }) });
        expect(manager.getGroupBadge(7)).toBe('b1204Xs5678');
        expect(manager.getGroupBadgesSnapshot().get(7)).toBe('b1204Xs5678');
        expect(dispatched).toEqual([ 'group_badges_updated', 'group_badges_updated' ]);
    });

    it('stays quiet when the badge is unchanged or the information is empty', () =>
    {
        handlerOf('GroupInformationEvent')({ getParser: () => ({ id: 7, badge: 'b0503Xs1234' }) });
        handlerOf('GroupInformationEvent')({ getParser: () => ({ id: 7, badge: 'b0503Xs1234' }) });
        handlerOf('GroupInformationEvent')({ getParser: () => ({ id: 0, badge: 'b9999Xs0000' }) });
        handlerOf('GroupInformationEvent')({ getParser: () => ({ id: 8, badge: '' }) });

        expect(manager.getGroupBadge(7)).toBe('b0503Xs1234');
        expect(manager.getGroupBadge(8)).toBe('');
        expect(dispatched).toEqual([ 'group_badges_updated' ]);
    });
});
