import { IMessageDataWrapper, IMessageParser } from '@olympus/api';

export interface IHotLookInfo
{
    gender: string;
    figureString: string;
}

export class HotLooksParser implements IMessageParser
{
    private _hotLooks: IHotLookInfo[] = [];

    public flush(): boolean
    {
        this._hotLooks = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        const count = wrapper.readInt();

        for(let i = 0; i < count; i++)
        {
            const gender = wrapper.readString();
            const figureString = wrapper.readString();

            this._hotLooks.push({ gender, figureString });
        }

        return true;
    }

    public get hotLooks(): IHotLookInfo[]
    {
        return this._hotLooks;
    }
}
