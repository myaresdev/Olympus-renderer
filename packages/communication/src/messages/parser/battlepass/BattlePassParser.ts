import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

export interface IBattlePassTier
{
    level: number;
    xpRequired: number;
    rewardType: string; // credits | pixels | points | badge | furni
    amount: number;
    pointsType: number; // currency type when rewardType === 'points'
    data: string;       // badge code (badge), items_base name (furni), else ''
    claimable: boolean;
    claimed: boolean;
}

export interface IBattlePassState
{
    active: boolean;
    seasonId: number;
    name: string;
    endsAt: number;
    xp: number;
    loginDays: number;
    onlineMinutes: number;
    xpPerLogin: number;
    xpPerHour: number;
    tiers: IBattlePassTier[];
}

export class BattlePassParser implements IMessageParser
{
    private _state: IBattlePassState = null;

    public flush(): boolean
    {
        this._state = null;

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        const active = wrapper.readBoolean();

        if(!active)
        {
            this._state = { active, seasonId: 0, name: '', endsAt: 0, xp: 0, loginDays: 0, onlineMinutes: 0, xpPerLogin: 0, xpPerHour: 0, tiers: [] };

            return true;
        }

        const seasonId = wrapper.readInt();
        const name = wrapper.readString();
        const endsAt = wrapper.readInt();
        const xp = wrapper.readInt();
        const loginDays = wrapper.readInt();
        const onlineMinutes = wrapper.readInt();
        const xpPerLogin = wrapper.readInt();
        const xpPerHour = wrapper.readInt();
        const tierCount = wrapper.readInt();
        const tiers: IBattlePassTier[] = [];

        for(let i = 0; i < tierCount; i++)
        {
            tiers.push({
                level: wrapper.readInt(),
                xpRequired: wrapper.readInt(),
                rewardType: wrapper.readString(),
                amount: wrapper.readInt(),
                pointsType: wrapper.readInt(),
                data: wrapper.readString(),
                claimable: wrapper.readBoolean(),
                claimed: wrapper.readBoolean()
            });
        }

        this._state = { active, seasonId, name, endsAt, xp, loginDays, onlineMinutes, xpPerLogin, xpPerHour, tiers };

        return true;
    }

    public get state(): IBattlePassState { return this._state; }
}
