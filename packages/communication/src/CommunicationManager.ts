import { ICommunicationManager, IConnection, IMessageConfiguration, IMessageEvent } from '@olympus/api';
import { GetConfiguration } from '@olympus/configuration';
import { GetEventDispatcher, NitroEventType, SocketReauthenticatedEvent } from '@olympus/events';
import { GetTickerTime, NitroLogger } from '@olympus/utils';
import { OlympusMessages } from './OlympusMessages';
import { SocketConnection } from './SocketConnection';
import { AuthenticatedEvent, ClientHelloMessageComposer, ClientPingEvent, DisconnectReasonEvent, InfoRetrieveMessageComposer, PongMessageComposer, PrepareLoginMessageComposer, SSOTicketMessageComposer, UniqueIDMessageComposer } from './messages';
import { Thumbmark } from '@thumbmarkjs/thumbmarkjs';

export class CommunicationManager implements ICommunicationManager
{
    private _connection: IConnection = new SocketConnection();
    private _messages: IMessageConfiguration = new OlympusMessages();

    private _pongInterval: any = null;
    private _messageEvents: IMessageEvent[] = [];
    private _socketClosedCallback: () => void = null;
    private _socketOpenedCallback: () => void = null;
    private _socketErrorCallback: () => void = null;
    private _socketReconnectedCallback: () => void = null;

    private _machineIdPromise: Promise<string> = null;
    private _initResolved: boolean = false;
    private _recoveryToken: string = '';
    private _loginDeferred: boolean = false;
    private _ticketHeld: boolean = false;
    private _loginWaiters: (() => void)[] = [];

    private async generateMachineID(): Promise<string>
    {
        try
        {
            const result = await new Thumbmark().get();

            return result.thumbmark ? `IID-${result.thumbmark}` : 'FAILED';
        }
        catch(error)
        {
            NitroLogger.warn('[CommunicationManager] Failed to generate machine ID', error);

            return 'FAILED';
        }
    }

    /**
     * The handshake carries a fingerprint of the machine that takes a fifth of a second of the page's thread. Asked
     * for here it is ready when the socket opens: init() does while the socket connects, and a page that loads the
     * client ahead of the visit can do it earlier still.
     */
    public prepareHandshake(): void
    {
        this._machineIdPromise ??= this.generateMachineID();
    }

    private async sendHandshake(): Promise<void>
    {
        this.prepareHandshake();

        const machineId = await this._machineIdPromise;

        this._connection.send(new ClientHelloMessageComposer(null, null, null, null));
        // Send the machine fingerprint (UniqueID) BEFORE the SSO ticket so the server
        // has the machineId available when it processes the login in Habbo.connect().
        this._connection.send(new UniqueIDMessageComposer(machineId, '', ''));

        if(this._loginDeferred)
        {
            this._ticketHeld = true;
            this._connection.send(new PrepareLoginMessageComposer(GetConfiguration().getValue('sso.ticket', null)));

            return;
        }

        this.sendTicket();
    }

    private sendTicket(): void
    {
        this._connection.send(new SSOTicketMessageComposer(
            GetConfiguration().getValue('sso.ticket', null),
            GetTickerTime(),
            this._recoveryToken));
    }

    /**
     * Before init(): the socket signs in without the session going online, until completeLogin(). An emulator
     * that does not know the prepared ticket ignores it, and the ticket sent by completeLogin() is then the login.
     */
    public deferLogin(): void
    {
        this._loginDeferred = true;
    }

    public completeLogin(): void
    {
        if(!this._loginDeferred) return;

        this._loginDeferred = false;

        if(this._ticketHeld)
        {
            this._ticketHeld = false;
            this.sendTicket();
        }

        const waiters = this._loginWaiters;

        this._loginWaiters = [];

        for(const waiter of waiters) waiter();
    }

    public get loginDeferred(): boolean
    {
        return this._loginDeferred;
    }

    /** Runs what needs the session online, at once or right after completeLogin() has sent the ticket. */
    public afterLogin(callback: () => void): void
    {
        if(this._loginDeferred) this._loginWaiters.push(callback);
        else callback();
    }

    constructor()
    {
        this._connection.registerMessages(this._messages);
    }

    public async init(): Promise<void>
    {
        // Store callback for cleanup
        this._socketClosedCallback = () =>
        {
            this.stopPong();
        };
        GetEventDispatcher().addEventListener(NitroEventType.SOCKET_CLOSED, this._socketClosedCallback);

        // Handle reconnection - re-authenticate when socket reconnects
        this._socketReconnectedCallback = () =>
        {
            NitroLogger.log('[CommunicationManager] Socket reconnected, re-authenticating...');

            if(GetConfiguration().getValue<boolean>('system.pong.manually', false)) this.startPong();

            void this.sendHandshake();
        };
        GetEventDispatcher().addEventListener(NitroEventType.SOCKET_RECONNECTED, this._socketReconnectedCallback);

        return new Promise((resolve, reject) =>
        {
            // Store callback for cleanup
            this._socketOpenedCallback = () =>
            {
                if(GetConfiguration().getValue<boolean>('system.pong.manually', false)) this.startPong();

                void this.sendHandshake();
            };
            GetEventDispatcher().addEventListener(NitroEventType.SOCKET_OPENED, this._socketOpenedCallback);

            // Store callback for cleanup
            this._socketErrorCallback = () =>
            {
                if(!this._initResolved) reject();
            };
            GetEventDispatcher().addEventListener(NitroEventType.SOCKET_ERROR, this._socketErrorCallback);

            // Store message events for cleanup
            const pingEvent = new ClientPingEvent((event: ClientPingEvent) => this.sendPong());
            const authEvent = new AuthenticatedEvent((event: AuthenticatedEvent) =>
            {
                const isReconnect = this._initResolved;
                const parser = event.getParser();

                this._recoveryToken = parser.recoveryToken;

                NitroLogger.log('[CommunicationManager] AuthenticatedEvent received (isReconnect=' + isReconnect + ')');

                this._connection.authenticated();

                if(!this._initResolved)
                {
                    this._initResolved = true;
                    resolve();
                }

                if(isReconnect)
                {
                    this._connection.ready();
                }

                event.connection.send(new InfoRetrieveMessageComposer());

                if(isReconnect)
                {
                    NitroLogger.log('[CommunicationManager] Dispatching SOCKET_REAUTHENTICATED');
                    GetEventDispatcher().dispatchEvent(new SocketReauthenticatedEvent(
                        NitroEventType.SOCKET_REAUTHENTICATED,
                        parser.sessionResumed,
                        parser.roomId));
                }
            });

            const disconnectEvent = new DisconnectReasonEvent((event: DisconnectReasonEvent) =>
            {
                const reason = event.getParser()?.reason ?? -1;

                NitroLogger.log('[CommunicationManager] Server disconnect reason ' + reason);

                this._connection.serverDisconnected(reason);
            });

            this._messageEvents.push(pingEvent, authEvent, disconnectEvent);
            this._connection.addMessageEvent(pingEvent);
            this._connection.addMessageEvent(authEvent);
            this._connection.addMessageEvent(disconnectEvent);

            this._connection.init(GetConfiguration().getValue<string>('socket.url'));
            // After the socket has started connecting: the fingerprint then overlaps the connection instead of following it.
            this.prepareHandshake();
        });
    }

    public dispose(): void
    {
        // Stop pong interval
        this.stopPong();

        // Remove event dispatcher listeners
        if(this._socketClosedCallback)
        {
            GetEventDispatcher().removeEventListener(NitroEventType.SOCKET_CLOSED, this._socketClosedCallback);
            this._socketClosedCallback = null;
        }

        if(this._socketOpenedCallback)
        {
            GetEventDispatcher().removeEventListener(NitroEventType.SOCKET_OPENED, this._socketOpenedCallback);
            this._socketOpenedCallback = null;
        }

        if(this._socketErrorCallback)
        {
            GetEventDispatcher().removeEventListener(NitroEventType.SOCKET_ERROR, this._socketErrorCallback);
            this._socketErrorCallback = null;
        }

        if(this._socketReconnectedCallback)
        {
            GetEventDispatcher().removeEventListener(NitroEventType.SOCKET_RECONNECTED, this._socketReconnectedCallback);
            this._socketReconnectedCallback = null;
        }

        // Remove message events
        for(const event of this._messageEvents)
        {
            this._connection.removeMessageEvent(event);
        }
        this._messageEvents = [];
        this._recoveryToken = '';
        this._loginDeferred = false;
        this._ticketHeld = false;
        this._loginWaiters = [];
    }

    protected startPong(): void
    {
        if(this._pongInterval) this.stopPong();

        this._pongInterval = setInterval(() => this.sendPong(), GetConfiguration().getValue<number>('system.pong.interval.ms', 20000));
    }

    protected stopPong(): void
    {
        if(!this._pongInterval) return;

        clearInterval(this._pongInterval);

        this._pongInterval = null;
    }

    protected sendPong(): void
    {
        this._connection?.send(new PongMessageComposer());
    }

    public registerMessageEvent(event: IMessageEvent): IMessageEvent
    {
        if(this._connection) this._connection.addMessageEvent(event);

        return event;
    }

    public removeMessageEvent(event: IMessageEvent): void
    {
        if(!this._connection) return;

        this._connection.removeMessageEvent(event);
    }

    public subscribeMessage<T extends IMessageEvent>(eventCtor: new (callback: (event: T) => void) => T, handler: (event: T) => void): () => void
    {
        if(!eventCtor || !handler) return () => {};

        const event = new eventCtor(handler);

        this.registerMessageEvent(event);

        return () => this.removeMessageEvent(event);
    }

    public get connection(): IConnection
    {
        return this._connection;
    }
}
