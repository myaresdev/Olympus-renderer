import { IMessageComposer } from '@olympus/api';

export class UserSettingsPrivacyComposer implements IMessageComposer<ConstructorParameters<typeof UserSettingsPrivacyComposer>>
{
    private _data: ConstructorParameters<typeof UserSettingsPrivacyComposer>;

    // profileVisible is the optional fourth flag; a server that reads three flags ignores it.
    constructor(onlineStatusVisible: boolean, friendsCanFollow: boolean, friendRequestsAllowed: boolean, profileVisible: boolean = true)
    {
        this._data = [ onlineStatusVisible, friendsCanFollow, friendRequestsAllowed, profileVisible ];
    }

    public getMessageArray()
    {
        return this._data;
    }

    public dispose(): void
    {
        return;
    }
}
