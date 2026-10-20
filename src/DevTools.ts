import { GetRoomEngine, RoomEngine } from '@olympus/room';
import { CreateLinkEvent } from '@olympus/utils';
export { };

declare global
{
	interface Window
	{
		NitroDevTools?:
		{
            roomEngine: RoomEngine;
            createLinkEvent: (link: string) => void;
		};
	}
}

window.NitroDevTools = {
    roomEngine: GetRoomEngine(),
    createLinkEvent: CreateLinkEvent
};
