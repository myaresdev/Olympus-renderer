import { afterEach, describe, expect, it, vi } from 'vitest';

const communication = vi.hoisted(() => ({ loginDeferred: false, afterLogin: vi.fn() }));

vi.mock('@olympus/communication', async (importOriginal) => ({
    ...await importOriginal<typeof import('@olympus/communication')>(),
    GetCommunication: () => communication
}));

import { RoomSessionManager } from './RoomSessionManager';

describe('RoomSessionManager restore with a deferred login', () =>
{
    afterEach(() =>
    {
        sessionStorage.clear();
        communication.loginDeferred = false;
        communication.afterLogin.mockReset();
    });

    it('waits for the session to go online before it returns to the last room', () =>
    {
        const manager = new RoomSessionManager();
        const createSession = vi.spyOn(manager, 'createSession').mockReturnValue(true);

        sessionStorage.setItem('nitro.session.lastRoomId', '12');
        communication.loginDeferred = true;

        expect(manager.tryRestoreSession()).toBe(false);
        expect(createSession).not.toHaveBeenCalled();
        expect(communication.afterLogin).toHaveBeenCalledTimes(1);

        communication.loginDeferred = false;
        communication.afterLogin.mock.calls[0][0]();

        expect(createSession).toHaveBeenCalledWith(12, null, -1, -1);
    });
});
