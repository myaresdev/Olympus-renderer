import { IMessageDataWrapper, IMessageParser, IRoomAmbient, IRoomAmbientGrade } from '@olympus/api';

export class RoomAmbientParser implements IMessageParser
{
    private _ambient: IRoomAmbient;

    public flush(): boolean
    {
        this._ambient = null;

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        const enabled = (wrapper.readInt() === 1);
        const mode = wrapper.readInt();
        const fixed = this.parseGrade(wrapper);
        const keyframes: IRoomAmbient['keyframes'] = [];

        let count = wrapper.readInt();

        while(count > 0)
        {
            const minute = wrapper.readInt();

            keyframes.push({ minute, ...this.parseGrade(wrapper) });

            count--;
        }

        this._ambient = { enabled, mode, fixed, keyframes };

        return true;
    }

    private parseGrade(wrapper: IMessageDataWrapper): IRoomAmbientGrade
    {
        return {
            color: wrapper.readInt(),
            brightness: wrapper.readInt(),
            saturation: wrapper.readInt(),
            contrast: wrapper.readInt()
        };
    }

    public get ambient(): IRoomAmbient
    {
        return this._ambient;
    }
}
