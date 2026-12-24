import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetConfiguration } from '@olympus/configuration';
import { CommunicationManager } from './CommunicationManager';
import { ClientHelloMessageComposer, PrepareLoginMessageComposer, SSOTicketMessageComposer, UniqueIDMessageComposer } from './messages';

vi.mock('@thumbmarkjs/thumbmarkjs', () => ({
    Thumbmark: class
    {
        public get = vi.fn().mockResolvedValue({ thumbmark: 'abc' });
    }
}));

describe('CommunicationManager deferred login', () =>
{
    const withConnection = () =>
    {
        const manager = new CommunicationManager();
        const connection = { init: vi.fn(), send: vi.fn(), addMessageEvent: vi.fn(), removeMessageEvent: vi.fn() };

        (manager as unknown as { _connection: unknown })._connection = connection;

        return { manager, connection, handshake: () => (manager as unknown as { sendHandshake(): Promise<void> }).sendHandshake() };
    };
    const sent = (send: ReturnType<typeof vi.fn>) => send.mock.calls.map(([ composer ]) => composer.constructor);
    const tickets = (send: ReturnType<typeof vi.fn>) => send.mock.calls
        .map(([ composer ]) => composer)
        .filter(composer => composer instanceof SSOTicketMessageComposer || composer instanceof PrepareLoginMessageComposer)
        .map(composer => composer.getMessageArray()[0]);

    beforeEach(() => GetConfiguration().setValue('sso.ticket', 'ticket-1'));

    it('logs in with the ticket when nobody deferred it', async () =>
    {
        const { connection, handshake } = withConnection();

        await handshake();

        expect(sent(connection.send)).toEqual([ ClientHelloMessageComposer, UniqueIDMessageComposer, SSOTicketMessageComposer ]);
    });

    it('prepares the ticket and logs in with it only when told to', async () =>
    {
        const { manager, connection, handshake } = withConnection();

        manager.deferLogin();
        await handshake();

        expect(sent(connection.send)).toEqual([ ClientHelloMessageComposer, UniqueIDMessageComposer, PrepareLoginMessageComposer ]);

        manager.completeLogin();
        manager.completeLogin();

        expect(sent(connection.send).slice(3)).toEqual([ SSOTicketMessageComposer ]);
        expect(tickets(connection.send)).toEqual([ 'ticket-1', 'ticket-1' ]);
    });

    it('sends the ordinary ticket when told to log in before the socket has opened', async () =>
    {
        const { manager, connection, handshake } = withConnection();

        manager.deferLogin();
        manager.completeLogin();

        expect(connection.send).not.toHaveBeenCalled();

        await handshake();

        expect(sent(connection.send)).toEqual([ ClientHelloMessageComposer, UniqueIDMessageComposer, SSOTicketMessageComposer ]);
    });

    it('runs what waits for the session at once when the login is not deferred', () =>
    {
        const { manager } = withConnection();
        const waiter = vi.fn();

        manager.afterLogin(waiter);

        expect(waiter).toHaveBeenCalledTimes(1);
    });

    it('runs what waits for the session once, after the ticket has gone', async () =>
    {
        const { manager, connection, handshake } = withConnection();
        const waiter = vi.fn(() => expect(sent(connection.send).at(-1)).toBe(SSOTicketMessageComposer));

        manager.deferLogin();
        await handshake();
        manager.afterLogin(waiter);

        expect(manager.loginDeferred).toBe(true);
        expect(waiter).not.toHaveBeenCalled();

        manager.completeLogin();
        manager.completeLogin();

        expect(manager.loginDeferred).toBe(false);
        expect(waiter).toHaveBeenCalledTimes(1);
    });

    it('forgets a deferral with the session', async () =>
    {
        const { manager, connection, handshake } = withConnection();

        manager.deferLogin();
        manager.dispose();
        await handshake();

        expect(sent(connection.send)).toEqual([ ClientHelloMessageComposer, UniqueIDMessageComposer, SSOTicketMessageComposer ]);
    });
});
