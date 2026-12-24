import { IAdvancedMap, IMessageDataWrapper, IMessageParser } from '@olympus/api';
import { AdvancedMap } from '@olympus/utils';
import { readBadgeSlots } from './BadgeSlots';

export class BadgesParser implements IMessageParser
{
    private _allBadgeCodes: string[];
    private _activeBadgeCodes: string[];
    private _badgeIds: IAdvancedMap<string, number>;

    public flush(): boolean
    {
        this._allBadgeCodes = [];
        this._activeBadgeCodes = null;
        this._badgeIds = null;

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._allBadgeCodes = [];
        this._activeBadgeCodes = [];
        this._badgeIds = new AdvancedMap();

        let count = wrapper.readInt();

        while(count > 0)
        {
            const badgeId = wrapper.readInt();
            const badgeCode = wrapper.readString();

            this._badgeIds.add(badgeCode, badgeId);

            this._allBadgeCodes.push(badgeCode);

            count--;
        }

        this._activeBadgeCodes = readBadgeSlots(wrapper);

        return true;
    }

    public getBadgeId(code: string): number
    {
        return this._badgeIds.getValue(code);
    }
    public getAllBadgeCodes(): string[]
    {
        return this._allBadgeCodes;
    }

    /** Indexed by slot: the badge worn in slot 1 is at index 0, a free slot is ''. */
    public getActiveBadgeCodes(): string[]
    {
        return this._activeBadgeCodes;
    }
}
