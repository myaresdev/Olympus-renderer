import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

/** The ids of the users this session blocks (2649). Separate from the ignore list, which is keyed by name. */
export class BlockedUsersParser implements IMessageParser
{
    private _blockedUserIds: number[];

    public flush(): boolean
    {
        this._blockedUserIds = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._blockedUserIds = [];

        let count = wrapper.readInt();

        while(count > 0)
        {
            this._blockedUserIds.push(wrapper.readInt());

            count--;
        }

        return true;
    }

    public get blockedUserIds(): number[]
    {
        return this._blockedUserIds;
    }
}
