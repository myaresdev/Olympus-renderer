import { RoomObjectLocationCacheItem } from './RoomObjectLocationCacheItem';
import { RoomObjectSortableSpriteCacheItem } from './RoomObjectSortableSpriteCacheItem';

export class RoomObjectCacheItem
{
    private _objectId: number;
    private _location: RoomObjectLocationCacheItem;
    private _sprites: RoomObjectSortableSpriteCacheItem;
    private _modelUpdateCounter: number = -1;

    constructor(accurateZ: string)
    {
        this._location = new RoomObjectLocationCacheItem(accurateZ);
        this._sprites = new RoomObjectSortableSpriteCacheItem();
    }

    public dispose(): void
    {
        if(this._location)
        {
            this._location.dispose();

            this._location = null;
        }

        if(this._sprites)
        {
            this._sprites.dispose();

            this._sprites = null;
        }
    }

    public get objectId(): number
    {
        return this._objectId;
    }

    public set objectId(objectId: number)
    {
        this._objectId = objectId;
    }

    /* True the first time, and whenever the object's model changed since the last call. */
    public modelChanged(counter: number): boolean
    {
        if(counter === this._modelUpdateCounter) return false;

        this._modelUpdateCounter = counter;

        return true;
    }

    public get location(): RoomObjectLocationCacheItem
    {
        return this._location;
    }

    public get sprites(): RoomObjectSortableSpriteCacheItem
    {
        return this._sprites;
    }
}
