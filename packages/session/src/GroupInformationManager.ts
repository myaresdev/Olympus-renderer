import { IGroupInformationManager } from '@olympus/api';
import { GetCommunication, GetHabboGroupBadgesMessageComposer, GroupInformationEvent, HabboGroupBadgesMessageEvent, RoomReadyMessageEvent } from '@olympus/communication';
import { GetEventDispatcher, NitroEvent, NitroEventType } from '@olympus/events';

export class GroupInformationManager implements IGroupInformationManager
{
    private _groupBadges: Map<number, string> = new Map();
    private _groupBadgesSnapshot: ReadonlyMap<number, string> | null = null;

    public init(): void
    {
        GetCommunication().registerMessageEvent(new RoomReadyMessageEvent(this.onRoomReadyMessageEvent.bind(this)));
        GetCommunication().registerMessageEvent(new HabboGroupBadgesMessageEvent(this.onGroupBadgesEvent.bind(this)));
        GetCommunication().registerMessageEvent(new GroupInformationEvent(this.onGroupInformationEvent.bind(this)));
    }

    private onRoomReadyMessageEvent(event: RoomReadyMessageEvent): void
    {
        GetCommunication().connection.send(new GetHabboGroupBadgesMessageComposer());
    }

    private onGroupBadgesEvent(event: HabboGroupBadgesMessageEvent): void
    {
        const parser = event.getParser();

        let didChange = false;

        for(const [ groupId, badgeId ] of parser.badges.entries())
        {
            if(this._groupBadges.get(groupId) === badgeId) continue;

            this._groupBadges.set(groupId, badgeId);
            didChange = true;
        }

        if(didChange) this.invalidateGroupBadgesSnapshot();
    }

    // The room badge list is only pushed on room entry; a badge edited in the
    // group manager reaches the client as group information, so that is the
    // freshest code for the group and the cache follows it.
    private onGroupInformationEvent(event: GroupInformationEvent): void
    {
        const parser = event.getParser();

        if(!parser || (parser.id <= 0) || !parser.badge) return;

        if(this._groupBadges.get(parser.id) === parser.badge) return;

        this._groupBadges.set(parser.id, parser.badge);
        this.invalidateGroupBadgesSnapshot();
    }

    private invalidateGroupBadgesSnapshot(): void
    {
        this._groupBadgesSnapshot = null;

        GetEventDispatcher().dispatchEvent(new NitroEvent(NitroEventType.GROUP_BADGES_UPDATED));
    }

    public getGroupBadge(groupId: number): string
    {
        return this._groupBadges.get(groupId) ?? '';
    }

    public getGroupBadgesSnapshot(): ReadonlyMap<number, string>
    {
        if(this._groupBadgesSnapshot) return this._groupBadgesSnapshot;

        this._groupBadgesSnapshot = new Map(this._groupBadges) as ReadonlyMap<number, string>;

        return this._groupBadgesSnapshot;
    }
}
