import { IIgnoredUsersManager } from '@olympus/api';
import { GetCommunication, GetIgnoredUsersComposer, IgnoreResultEvent, IgnoreUserComposer, IgnoreUserIdComposer, IgnoredUsersEvent, UnignoreUserComposer } from '@olympus/communication';
import { GetEventDispatcher, NitroEvent, NitroEventType } from '@olympus/events';

export class IgnoredUsersManager implements IIgnoredUsersManager
{
    private _ignoredUsers: string[] = [];
    private _ignoredUsersSnapshot: ReadonlyArray<string> | null = null;

    private invalidateIgnoredUsersSnapshot(): void
    {
        this._ignoredUsersSnapshot = null;

        GetEventDispatcher().dispatchEvent(new NitroEvent(NitroEventType.IGNORED_USERS_UPDATED));
    }

    public getIgnoredUsersSnapshot(): ReadonlyArray<string>
    {
        if(this._ignoredUsersSnapshot) return this._ignoredUsersSnapshot;

        this._ignoredUsersSnapshot = Object.freeze<string[]>([ ...this._ignoredUsers ]) as ReadonlyArray<string>;

        return this._ignoredUsersSnapshot;
    }

    public init(): void
    {
        GetCommunication().registerMessageEvent(new IgnoredUsersEvent(this.onIgnoredUsersEvent.bind(this)));
        GetCommunication().registerMessageEvent(new IgnoreResultEvent(this.onIgnoreResultEvent.bind(this)));
    }

    public requestIgnoredUsers(username: string): void
    {
        GetCommunication().connection.send(new GetIgnoredUsersComposer(username));
    }

    private onIgnoredUsersEvent(event: IgnoredUsersEvent): void
    {
        if(!event) return;

        const parser = event.getParser();

        if(!parser) return;

        this._ignoredUsers = parser.ignoredUsers;
        this.invalidateIgnoredUsersSnapshot();
    }

    private onIgnoreResultEvent(event: IgnoreResultEvent): void
    {
        if(!event) return;

        const parser = event.getParser();

        if(!parser) return;

        const name = parser.name;

        switch(parser.result)
        {
            case 0:
                return;
            case 1:
                this.addUserToIgnoreList(name);
                return;
            case 2:
                // The list was full: the server dropped its oldest entry to make room. Only when the user was
                // really added, or a user already on the list cost someone else their place.
                if(this.addUserToIgnoreList(name))
                {
                    this._ignoredUsers.shift();
                    this.invalidateIgnoredUsersSnapshot();
                }
                return;
            case 3:
                this.removeUserFromIgnoreList(name);
                return;
        }
    }

    /** Whether the user was added; false when already on the list. */
    private addUserToIgnoreList(name: string): boolean
    {
        if(this._ignoredUsers.indexOf(name) >= 0) return false;

        this._ignoredUsers.push(name);
        this.invalidateIgnoredUsersSnapshot();

        return true;
    }

    private removeUserFromIgnoreList(name: string): void
    {
        const index = this._ignoredUsers.indexOf(name);

        if(index < 0) return;

        this._ignoredUsers.splice(index, 1);
        this.invalidateIgnoredUsersSnapshot();
    }

    public ignoreUserId(id: number): void
    {
        GetCommunication().connection.send(new IgnoreUserIdComposer(id));
    }

    public ignoreUser(name: string): void
    {
        GetCommunication().connection.send(new IgnoreUserComposer(name));
    }

    public unignoreUser(name: string): void
    {
        GetCommunication().connection.send(new UnignoreUserComposer(name));
    }

    public isIgnored(name: string): boolean
    {
        return (this._ignoredUsers.indexOf(name) >= 0);
    }
}
