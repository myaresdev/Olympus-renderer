import { IMessageDataWrapper, IMessageParser } from '@olympus/api';
import { readBadgeSlots } from '../../inventory/badges/BadgeSlots';

export class UserCurrentBadgesParser implements IMessageParser
{
    private _userId: number;
    private _badges: string[];

    public flush(): boolean
    {
        this._userId = null;
        this._badges = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._userId = wrapper.readInt();

        this._badges = readBadgeSlots(wrapper);

        return true;
    }

    public get userId(): number
    {
        return this._userId;
    }

    /** Indexed by slot: the badge worn in slot 1 is at index 0, a free slot is ''. */
    public get badges(): string[]
    {
        return this._badges;
    }
}
