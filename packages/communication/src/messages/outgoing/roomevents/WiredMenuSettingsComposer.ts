import { IMessageComposer } from '@olympus/api';

/**
 * WiredMenuSettingsSave (1226): the official wired menu preferences. The fourth field is an int the
 * official client always sends as 0; the server only persists wiredWhisperDisabled.
 */
export class WiredMenuSettingsComposer implements IMessageComposer<[boolean, boolean, boolean, number, boolean, boolean, string]>
{
    private _data: [boolean, boolean, boolean, number, boolean, boolean, string];

    constructor(menuButton: boolean, inspectButton: boolean, playTestMode: boolean, wiredWhisperDisabled: boolean, showAllNotifications: boolean, uiStyle: string)
    {
        this._data = [ menuButton, inspectButton, playTestMode, 0, wiredWhisperDisabled, showAllNotifications, uiStyle ];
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
