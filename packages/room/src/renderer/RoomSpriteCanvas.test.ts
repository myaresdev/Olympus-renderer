import { IRoomObject, IRoomObjectSprite, IRoomObjectSpriteVisualization } from '@olympus/api';
import { describe, expect, it, vi } from 'vitest';
import { RoomObjectCache } from './cache';
import { RoomSpriteCanvas } from './RoomSpriteCanvas';

const { TestVector3d } = vi.hoisted(() => ({
    TestVector3d: class
    {
        constructor(public x: number = 0, public y: number = 0, public z: number = 0)
        {}

        public assign(vector: { x: number; y: number; z: number }): void
        {
            this.x = vector.x;
            this.y = vector.y;
            this.z = vector.z;
        }
    }
}));

vi.mock('@olympus/utils', () => ({
    GetTicker: () => ({ deltaTime: 1 }),
    TextureUtils: {},
    Vector3d: TestVector3d
}));

vi.mock('@olympus/configuration', () => ({
    GetConfiguration: () => ({ getValue: (_key: string, fallback: unknown) => fallback })
}));

vi.mock('../utils', () => ({
    RoomEnterEffect: { isVisualizationOn: () => false },
    RoomGeometry: class {},
    RoomRotatingEffect: {},
    RoomShakingEffect: {}
}));

describe('RoomSpriteCanvas', () =>
{
    it('keeps a furniture badge layer in front of its base layer', () =>
    {
        const baseSprite = createSprite('', 0);
        const badgeSprite = createSprite('BADGE', -(0.001 * Math.sqrt(0.5)));
        const visualization = {
            instanceId: 1,
            updateSpriteCounter: 1,
            sprites: [baseSprite, badgeSprite],
            update: vi.fn()
        } as unknown as IRoomObjectSpriteVisualization;
        const object = {
            instanceId: 1,
            updateCounter: 1,
            visualization,
            model: { getValue: () => Number.NaN },
            getLocation: () => new TestVector3d(0, 0, 0)
        } as unknown as IRoomObject;
        const canvas = Object.create(RoomSpriteCanvas.prototype) as RoomSpriteCanvas & Record<string, unknown>;

        Object.assign(canvas, {
            _objectCache: new RoomObjectCache(''),
            _geometry: {
                updateId: 1,
                getScreenPosition: () => new TestVector3d(0, 0, 0)
            },
            _width: 100,
            _height: 100,
            _screenOffsetX: 0,
            _screenOffsetY: 0,
            _noSpriteVisibilityChecking: true,
            _sortableSprites: []
        });

        const spriteCount = (canvas as any).renderObject(object, '1', 0, true, false, 0);
        const [baseSortable, badgeSortable] = (canvas as any)._sortableSprites;

        expect(spriteCount).toBe(2);
        expect(badgeSortable.z).toBeLessThan(baseSortable.z);
    });

    it.each([
        [1, false, 0],
        [3, false, 1],
        [1, true, 0],
        [3, true, 1]
    ])('culls a sprite by its drawn size (scale %f, flipH %s -> %i sprites)', (scale, flipH, expected) =>
    {
        // Unscaled the 39px sprite lies fully outside the 100px canvas
        // (x -50..-11, or 111..150 when flipped from x = 150); at 300% it
        // reaches into the canvas (-50..67, or 33..150) and must not be culled.
        const sprite = createSprite('', 0);

        sprite.scale = scale;
        sprite.flipH = flipH;
        sprite.offsetX = flipH ? 100 : -100;

        const visualization = {
            instanceId: 1,
            updateSpriteCounter: 1,
            sprites: [sprite],
            update: vi.fn()
        } as unknown as IRoomObjectSpriteVisualization;
        const object = {
            instanceId: 1,
            updateCounter: 1,
            visualization,
            model: { getValue: () => Number.NaN },
            getLocation: () => new TestVector3d(0, 0, 0)
        } as unknown as IRoomObject;
        const canvas = Object.create(RoomSpriteCanvas.prototype) as RoomSpriteCanvas & Record<string, unknown>;

        Object.assign(canvas, {
            _objectCache: new RoomObjectCache(''),
            _geometry: {
                updateId: 1,
                getScreenPosition: () => new TestVector3d(0, 0, 0)
            },
            _width: 100,
            _height: 100,
            _scale: 1,
            _screenOffsetX: 0,
            _screenOffsetY: 0,
            _noSpriteVisibilityChecking: false,
            _usesExclusionRectangles: false,
            _sortableSprites: []
        });

        expect((canvas as any).renderObject(object, '1', 0, true, false, 0)).toBe(expected);
    });

    it('rolls a sprite out when the pointer enters and leaves it within one frame', () =>
    {
        const events: string[] = [];
        const sprite = {
            label: '7',
            tag: 'avatar',
            x: 0,
            y: 0,
            offsetX: 0,
            offsetY: 0,
            skipMouseHandling: false,
            clickHandling: false,
            containsPoint: (point: { x: number; y: number }) => (point.x >= 0) && (point.x < 40) && (point.y >= 0) && (point.y < 40)
        };
        const canvas = Object.create(RoomSpriteCanvas.prototype) as RoomSpriteCanvas & Record<string, unknown>;

        Object.assign(canvas, {
            _id: 1,
            _width: 100,
            _height: 100,
            _scale: 1,
            _screenOffsetX: 0,
            _screenOffsetY: 0,
            _eventId: 0,
            _mouseCheckCount: 0,
            _mouseMoveDeferred: false,
            _mouseSpriteWasHit: false,
            _mouseOldX: -1,
            _mouseOldY: -1,
            _mouseLocation: { x: 0, y: 0 },
            _spriteCount: 1,
            _activeSpriteCount: 1,
            _mouseActiveObjects: new Map(),
            _eventCache: new Map(),
            _display: { getChildAt: () => sprite },
            _geometry: {},
            _container: { getRoomObject: () => ({ mouseHandler: { mouseEvent: (event: { type: string }) => events.push(event.type) } }) }
        });

        canvas.handleMouseEvent(10, 10, 'mousemove', false, false, false, false);
        canvas.handleMouseEvent(90, 90, 'mousemove', false, false, false, false);

        expect(events).toEqual([ 'mouseover' ]);

        canvas.update();

        expect(events).toEqual([ 'mouseover', 'mouseout' ]);

        canvas.update();

        expect(events).toEqual([ 'mouseover', 'mouseout' ]);
    });

    it('updates a visualization outside the animation tick only when the object is new or its model changed', () =>
    {
        const update = vi.fn();
        const visualization = {
            instanceId: 1,
            updateSpriteCounter: 1,
            sprites: [createSprite('', 0)],
            update
        } as unknown as IRoomObjectSpriteVisualization;
        const model = { updateCounter: 4, getValue: () => Number.NaN };
        const object = {
            instanceId: 1,
            updateCounter: 1,
            visualization,
            model,
            getLocation: () => new TestVector3d(0, 0, 0)
        } as unknown as IRoomObject;
        const canvas = Object.create(RoomSpriteCanvas.prototype) as RoomSpriteCanvas & Record<string, unknown>;

        Object.assign(canvas, {
            _objectCache: new RoomObjectCache(''),
            _geometry: {
                updateId: 1,
                getScreenPosition: () => new TestVector3d(0, 0, 0)
            },
            _width: 100,
            _height: 100,
            _screenOffsetX: 0,
            _screenOffsetY: 0,
            _noSpriteVisibilityChecking: true,
            _sortableSprites: []
        });

        const render = (updateVisuals: boolean) => (canvas as any).renderObject(object, '1', 0, false, updateVisuals, 0);

        render(false);
        expect(update).toHaveBeenCalledTimes(1);

        render(false);
        expect(update).toHaveBeenCalledTimes(1);

        model.updateCounter = 5;
        render(false);
        expect(update).toHaveBeenCalledTimes(2);

        render(false);
        expect(update).toHaveBeenCalledTimes(2);

        render(true);
        expect(update).toHaveBeenCalledTimes(3);
    });

    it.each([
        [1, 1],
        [2, 1],
        [4, 1],
        [0.5, 2],
        [0.25, 4],
        [0, 1]
    ])('renders the master filters at resolution %i for display scale %f', (scale, resolution) =>
    {
        expect(RoomSpriteCanvas.getMasterFilterResolution(scale)).toBe(resolution);
    });

    it('moves the master and display filters to 1/scale below 1x and back to 1', () =>
    {
        const filter = { resolution: 1 as number | 'inherit' };
        const displayFilter = { resolution: 1 as number | 'inherit' };
        const canvas = Object.create(RoomSpriteCanvas.prototype) as RoomSpriteCanvas & Record<string, unknown>;

        Object.assign(canvas, { _master: { filters: [filter] }, _display: { filters: [displayFilter] }, _scale: 0.5 });

        (canvas as any).syncMasterFilterResolution();

        expect(filter.resolution).toBe(2);
        expect(displayFilter.resolution).toBe(2);

        Object.assign(canvas, { _scale: 1 });

        (canvas as any).syncMasterFilterResolution();

        expect(filter.resolution).toBe(1);
        expect(displayFilter.resolution).toBe(1);
    });
});

const createSprite = (tag: string, relativeDepth: number): IRoomObjectSprite => ({
    visible: true,
    texture: {
        source: {},
        width: 39,
        height: 39
    },
    offsetX: 0,
    offsetY: 0,
    flipH: false,
    flipV: false,
    spriteType: 1,
    libraryAssetName: '',
    tag,
    relativeDepth
} as unknown as IRoomObjectSprite);
