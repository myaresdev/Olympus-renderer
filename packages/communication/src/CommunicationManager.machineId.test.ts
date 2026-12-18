import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommunicationManager } from './CommunicationManager';
import { UniqueIDMessageComposer } from './messages';

const fingerprint = vi.hoisted(() => vi.fn());

vi.mock('@thumbmarkjs/thumbmarkjs', () => ({
    Thumbmark: class
    {
        public get = fingerprint;
    }
}));

describe('CommunicationManager machine fingerprint', () =>
{
    const withConnection = () =>
    {
        const manager = new CommunicationManager();
        const connection = { init: vi.fn(), send: vi.fn(), addMessageEvent: vi.fn(), removeMessageEvent: vi.fn() };

        (manager as unknown as { _connection: unknown })._connection = connection;

        return { manager, connection, handshake: () => (manager as unknown as { sendHandshake(): Promise<void> }).sendHandshake() };
    };
    const sentMachineIds = (send: ReturnType<typeof vi.fn>) => send.mock.calls
        .map(([ composer ]) => composer)
        .filter(composer => composer instanceof UniqueIDMessageComposer)
        .map(composer => composer.getMessageArray()[0]);

    beforeEach(() =>
    {
        fingerprint.mockReset();
        fingerprint.mockResolvedValue({ thumbmark: 'abc' });
    });

    it('is taken once, however early it is asked for, and sent with every handshake', async () =>
    {
        const { manager, connection, handshake } = withConnection();

        manager.prepareHandshake();
        manager.prepareHandshake();

        expect(fingerprint).toHaveBeenCalledTimes(1);

        await handshake();
        await handshake();

        expect(fingerprint).toHaveBeenCalledTimes(1);
        expect(sentMachineIds(connection.send)).toEqual([ 'IID-abc', 'IID-abc' ]);
    });

    it('is taken by the handshake when nobody asked before', async () =>
    {
        const { connection, handshake } = withConnection();

        await handshake();

        expect(fingerprint).toHaveBeenCalledTimes(1);
        expect(sentMachineIds(connection.send)).toEqual([ 'IID-abc' ]);
    });

    it('starts as init() starts the socket, without waiting for it to open', () =>
    {
        const { manager, connection } = withConnection();

        void manager.init();

        expect(connection.init).toHaveBeenCalledTimes(1);
        expect(fingerprint).toHaveBeenCalledTimes(1);
        expect(connection.init.mock.invocationCallOrder[0]).toBeLessThan(fingerprint.mock.invocationCallOrder[0]);
        expect(connection.send).not.toHaveBeenCalled();

        manager.dispose();
    });
});
