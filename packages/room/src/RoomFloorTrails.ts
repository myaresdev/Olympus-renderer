import { IRoomInstance, IRoomObjectController, RoomObjectCategory } from '@olympus/api';
import { Vector3d } from '@olympus/utils';
import { FloorMarkVisualization } from './object/visualization/FloorMarkVisualization';
import { FLOOR_MARK_LIFETIME, FLOOR_MARKS_PER_ROOM, FloorTrailPath, floorTrailPlace, IFloorTrailPoint } from './utils/FloorTrail';

export interface IRoomFloorTrailsHost
{
    getRoomInstance(roomId: number): IRoomInstance;
    getRoomObjectUser(roomId: number, objectId: number): IRoomObjectController;
}

interface IFloorTrail
{
    roomId: number;
    objectId: number;
    points: IFloorTrailPoint[];
    path: FloorTrailPath;
}

interface IFloorMark
{
    id: number;
    born: number;
}

/*
 * The floor trails of every room (utils/FloorTrail): which units leave marks, and the marks they left.
 * A mark is a room object of its own category, with no logic and nothing to click, made and removed here.
 */
export class RoomFloorTrails
{
    public static MARK_TYPE: string = 'floor_mark';

    private _host: IRoomFloorTrailsHost;
    private _trails: Map<string, IFloorTrail> = new Map();
    private _marks: Map<number, IFloorMark[]> = new Map();
    private _nextMarkId: number = 1;

    constructor(host: IRoomFloorTrailsHost)
    {
        this._host = host;
    }

    private static key(roomId: number, objectId: number): string
    {
        return `${ roomId }:${ objectId }`;
    }

    /* The unit leaves marks at these points from now on; none with null or no points. */
    public setTrail(roomId: number, objectId: number, points: IFloorTrailPoint[]): void
    {
        const key = RoomFloorTrails.key(roomId, objectId);

        if(!points || !points.length)
        {
            this._trails.delete(key);

            return;
        }

        const existing = this._trails.get(key);

        // the same trail goes on from its last mark: a new packet does not start it again
        if(existing) existing.points = points;
        else this._trails.set(key, { roomId, objectId, points, path: new FloorTrailPath() });
    }

    /* The unit is gone. The marks it left stay until they fade. */
    public removeUnit(roomId: number, objectId: number): void
    {
        this._trails.delete(RoomFloorTrails.key(roomId, objectId));
    }

    /* The room is gone, its objects with it. */
    public removeRoom(roomId: number): void
    {
        for(const [ key, trail ] of this._trails)
        {
            if(trail.roomId === roomId) this._trails.delete(key);
        }

        this._marks.delete(roomId);
    }

    public get trailCount(): number
    {
        return this._trails.size;
    }

    public markCount(roomId: number): number
    {
        const marks = this._marks.get(roomId);

        return (marks ? marks.length : 0);
    }

    /* Once a frame: the units that moved leave their marks, the marks that faded go. */
    public update(time: number): void
    {
        for(const [ key, trail ] of this._trails)
        {
            const object = this._host.getRoomObjectUser(trail.roomId, trail.objectId);

            if(!object)
            {
                this._trails.delete(key);

                continue;
            }

            const location = object.getLocation();
            const places = trail.path.advance(location.x, location.y);

            if(!places.length) continue;

            const degrees = object.getDirection().x;

            for(const place of places)
            {
                for(const point of trail.points)
                {
                    const at = floorTrailPlace(place.x, place.y, degrees, point);

                    this.addMark(trail.roomId, at.x, at.y, location.z, time);
                }
            }
        }

        for(const [ roomId, marks ] of this._marks)
        {
            while(marks.length && (((time - marks[0].born) >= FLOOR_MARK_LIFETIME) || (marks.length > FLOOR_MARKS_PER_ROOM)))
            {
                this.removeMark(roomId, marks.shift());
            }

            if(!marks.length) this._marks.delete(roomId);
        }
    }

    private addMark(roomId: number, x: number, y: number, z: number, time: number): void
    {
        const instance = this._host.getRoomInstance(roomId);

        if(!instance) return;

        const id = this._nextMarkId++;
        const object = instance.createRoomObject(id, 1, RoomFloorTrails.MARK_TYPE, RoomObjectCategory.FLOOR_MARK) as IRoomObjectController;

        if(!object) return;

        object.setLocation(new Vector3d(x, y, z));
        object.setVisualization(new FloorMarkVisualization());
        object.isReady = true;

        let marks = this._marks.get(roomId);

        if(!marks)
        {
            marks = [];

            this._marks.set(roomId, marks);
        }

        marks.push({ id, born: time });
    }

    private removeMark(roomId: number, mark: IFloorMark): void
    {
        const instance = this._host.getRoomInstance(roomId);

        if(instance) instance.removeRoomObject(mark.id, RoomObjectCategory.FLOOR_MARK);
    }
}
