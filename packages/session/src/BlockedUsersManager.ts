import { IBlockedUsersManager } from '@olympus/api';
import { BlockedUsersEvent, BlockResultEvent, BlockResultParser, BlockUserComposer, GetBlockedUsersComposer, GetCommunication, UnblockUserComposer } from '@olympus/communication';
import { GetEventDispatcher, NitroEvent, NitroEventType } from '@olympus/events';

/**
 * The block list is a session cache of user ids, separate from the ignore list (keyed by name).
 * The server owns it: 485 asks for it, 697 / 1886 change it, and the server answers with the
 * full list (2649) or a per-user result (366).
 */
export class BlockedUsersManager implements IBlockedUsersManager
{
    private _blockedUserIds: number[] = [];
    private _blockedUserIdsSnapshot: ReadonlyArray<number> | null = null;

    private invalidateBlockedUsersSnapshot(): void
    {
        this._blockedUserIdsSnapshot = null;

        GetEventDispatcher().dispatchEvent(new NitroEvent(NitroEventType.BLOCKED_USERS_UPDATED));
    }

    public getBlockedUsersSnapshot(): ReadonlyArray<number>
    {
        if(this._blockedUserIdsSnapshot) return this._blockedUserIdsSnapshot;

        this._blockedUserIdsSnapshot = Object.freeze<number[]>([ ...this._blockedUserIds ]) as ReadonlyArray<number>;

        return this._blockedUserIdsSnapshot;
    }

    public init(): void
    {
        GetCommunication().registerMessageEvent(new BlockedUsersEvent(this.onBlockedUsersEvent.bind(this)));
        GetCommunication().registerMessageEvent(new BlockResultEvent(this.onBlockResultEvent.bind(this)));
    }

    public requestBlockedUsers(): void
    {
        GetCommunication().connection.send(new GetBlockedUsersComposer());
    }

    private onBlockedUsersEvent(event: BlockedUsersEvent): void
    {
        const parser = event?.getParser();

        if(!parser) return;

        this._blockedUserIds = [ ...parser.blockedUserIds ];
        this.invalidateBlockedUsersSnapshot();
    }

    private onBlockResultEvent(event: BlockResultEvent): void
    {
        const parser = event?.getParser();

        if(!parser) return;

        switch(parser.result)
        {
            case BlockResultParser.UNBLOCKED:
                this.removeUserFromBlockList(parser.userId);
                return;
            case BlockResultParser.BLOCKED:
                this.addUserToBlockList(parser.userId);
                return;
        }
    }

    private addUserToBlockList(userId: number): void
    {
        if(this._blockedUserIds.indexOf(userId) >= 0) return;

        this._blockedUserIds.push(userId);
        this.invalidateBlockedUsersSnapshot();
    }

    private removeUserFromBlockList(userId: number): void
    {
        const index = this._blockedUserIds.indexOf(userId);

        if(index < 0) return;

        this._blockedUserIds.splice(index, 1);
        this.invalidateBlockedUsersSnapshot();
    }

    public blockUser(userId: number): void
    {
        GetCommunication().connection.send(new BlockUserComposer(userId));
    }

    public unblockUser(userId: number): void
    {
        GetCommunication().connection.send(new UnblockUserComposer(userId));
    }

    public isBlocked(userId: number): boolean
    {
        return (this._blockedUserIds.indexOf(userId) >= 0);
    }
}
