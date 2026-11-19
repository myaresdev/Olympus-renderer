import { AvatarAction, RoomObjectCategory, RoomObjectVariable } from '@olympus/api';
import { Point, Rectangle } from 'pixi.js';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { RoomPreviewer } from './RoomPreviewer';

vi.mock('./GetRoomMessageHandler', () => ({
    GetRoomMessageHandler: () => ({})
}));

vi.mock('./GetRoomEngine', () => ({
    GetRoomEngine: () => null
}));

const makePreviewer = (category = RoomObjectCategory.FLOOR) => {
    let roomDirection = 90;
    const roomObject = {
        getDirection: () => ({ x: roomDirection }),
        getLocation: () => ({ x: 0.5, y: 2.3, z: 1.8 }),
        model: {
            getValue: vi.fn((variable) => {
                if(variable === RoomObjectVariable.FURNITURE_SIZE_Z) return 1.4;
                if(variable === RoomObjectVariable.FURNITURE_CENTER_Z) return 0.25;

                return [ 0, 90, 180, 270 ];
            }),
            setValue: vi.fn()
        },
        setDirection: vi.fn((direction) => {
            roomDirection = direction.x;
        })
    };
    const roomEngine = {
        changeObjectState: vi.fn(),
        getRoomInstanceGeometry: vi.fn(() => ({ isZoomedIn: () => false, performZoomIn: vi.fn(), performZoomOut: vi.fn() })),
        getRoomInstanceRenderingCanvas: vi.fn(() => null),
        getRoomInstanceRenderingCanvasOffset: vi.fn(() => null),
        getRoomInstanceRenderingCanvasScale: vi.fn(() => 1),
        getRoomObject: vi.fn(() => roomObject),
        objectEventHandler: { getValidRoomObjectDirection: vi.fn((_object, clockwise) => (clockwise ? 180 : 0)) },
        setRoomInstanceRenderingCanvasMask: vi.fn(),
        setRoomInstanceRenderingCanvasScale: vi.fn(),
        updateRoomObjectFloor: vi.fn(),
        updateRoomObjectUserAction: vi.fn(),
        updateRoomObjectUserLocation: vi.fn(),
        updateRoomObjectUserPosture: vi.fn(),
        updateRoomObjectWallLocation: vi.fn()
    };
    const previewer = Object.create(RoomPreviewer.prototype) as RoomPreviewer;
    const internals = previewer as unknown as {
        _automaticStateChange: boolean;
        _currentAvatarAction: number;
        _currentAvatarDirection: number;
        _currentAvatarHeadDirection: number;
        _currentPreviewMode: string;
        _currentPreviewNeedsZoomOut: boolean;
        _currentPreviewObjectCategory: number;
        _currentPreviewRectangle: Rectangle;
        _currentPreviewScale: number;
        _previewCanvasScale: number;
        _currentPreviewCanvasHeight: number;
        _currentPreviewCanvasWidth: number;
        _addViewOffset: Point;
        _centerWallItems: boolean;
        _centerPreviewObject: boolean;
        _previewObjectBounds: Rectangle;
        getCanvasOffset(point: Point): Point;
        onRoomObjectAdded(event: object): void;
        validatePreviewSize(point: Point): Point;
        _previewCapabilities: object;
        _previewCapabilityListeners: Set<() => void>;
        refreshPreviewCapabilities(): void;
    };

    Object.assign(previewer, {
        _roomEngine: roomEngine,
        _previewRoomId: 77,
        _currentAvatarAction: 0,
        _currentAvatarDirection: 2,
        _currentAvatarHeadDirection: 3,
        _currentPreviewObjectCategory: category,
        _currentPreviewMode: 'floor',
        _currentPreviewRectangle: new Rectangle(),
        _currentPreviewCanvasHeight: 240,
        _currentPreviewCanvasWidth: 360,
        _addViewOffset: new Point(),
        _centerWallItems: false,
        _centerPreviewObject: false,
        _previewObjectBounds: null,
        _visibleCanvasHeight: 0,
        _currentPreviewScale: RoomPreviewer.SCALE_NORMAL,
        // Object.create skips the constructor, so the field defaults have to be restated.
        _previewCanvasScale: 1,
        _backgroundImageFocus: { x: 0.5, y: 0.5 },
        _backgroundImageFollowsZoom: true,
        _previewCapabilities: {
            mode: 'none',
            canRotate: false,
            canChangeState: false,
            canUseAvatarActions: false,
            canZoomIn: false,
            canZoomOut: false
        },
        _previewCapabilityListeners: new Set(),
        _automaticStateChange: true
    });

    return { previewer, internals, roomEngine, roomObject };
};

/**
 * The fill sprite is injected rather than left to be built: the real one is
 * `new Sprite(Texture.WHITE)`, and Texture.WHITE wants a 2d canvas jsdom does not have.
 */
const makeFill = () => ({
    width: 0,
    height: 0,
    tint: 0,
    texture: null as object,
    destroyed: false,
    parent: null as object,
    position: { set: vi.fn() },
    destroy: vi.fn()
});

const setUpCanvas = (previewer: RoomPreviewer, roomEngine: Record<string, unknown>, fill: ReturnType<typeof makeFill>, picture: object = null) => {
    const display = { addChildAt: vi.fn() };

    Object.assign(roomEngine, {
        getRoomInstanceDisplay: vi.fn(() => display),
        getRoomInstanceGeometry: vi.fn(() => ({ adjustLocation: vi.fn() }))
    });

    fill.parent = display;
    fill.texture = picture;

    Object.assign(previewer as unknown as Record<string, unknown>, { _backgroundSprite: fill, _backgroundImageTexture: picture });

    return display;
};

describe('RoomPreviewer catalog controls', () => {
    it('draws the room at the scale the stage asked for and keeps it there', () => {
        const { previewer, internals, roomEngine } = makePreviewer();

        previewer.previewCanvasScale = 2;

        expect(roomEngine.setRoomInstanceRenderingCanvasScale).toHaveBeenCalledWith(77, RoomPreviewer.PREVIEW_CANVAS_ID, 2, null, null, false, true);

        // The auto-fit pass runs on every frame; before this scale existed it read a
        // literal 1 and pulled a zoomed stage straight back to room scale.
        roomEngine.getRoomInstanceRenderingCanvasScale.mockReturnValue(2);
        (roomEngine.setRoomInstanceRenderingCanvasScale as ReturnType<typeof vi.fn>).mockClear();

        internals._currentPreviewRectangle = new Rectangle(0, 0, 10, 10);
        internals._currentPreviewNeedsZoomOut = false;
        internals.validatePreviewSize(new Point());

        expect(roomEngine.setRoomInstanceRenderingCanvasScale).not.toHaveBeenCalled();
    });

    it('reports stable capabilities for the object that is actually loaded', () => {
        const { previewer, internals } = makePreviewer();

        internals.refreshPreviewCapabilities();

        expect((previewer as any).getPreviewCapabilities()).toEqual({
            mode: 'floor',
            canRotate: true,
            canChangeState: true,
            canUseAvatarActions: false,
            canZoomIn: false,
            canZoomOut: true
        });
    });

    it('notifies subscribers when zoom availability changes', () => {
        const { previewer, internals } = makePreviewer();
        const listener = vi.fn();
        const unsubscribe = (previewer as any).subscribePreviewCapabilities(listener);

        internals.refreshPreviewCapabilities();
        previewer.zoomOut();

        expect(listener).toHaveBeenCalled();
        expect((previewer as any).getPreviewCapabilities()).toMatchObject({ canZoomIn: true, canZoomOut: false });

        unsubscribe();
    });

    it('distinguishes avatar actions from furniture interactions', () => {
        const { previewer, internals } = makePreviewer(RoomObjectCategory.UNIT);

        internals._currentPreviewMode = 'avatar';
        internals.refreshPreviewCapabilities();

        expect((previewer as any).getPreviewCapabilities()).toMatchObject({
            mode: 'avatar',
            canRotate: true,
            canChangeState: false,
            canUseAvatarActions: true
        });
    });

    it('keeps wall-item mirroring available without floor-direction metadata', () => {
        const { previewer, internals, roomObject } = makePreviewer(RoomObjectCategory.WALL);

        internals._currentPreviewMode = 'wall';
        roomObject.model.getValue.mockImplementation(() => []);
        internals.refreshPreviewCapabilities();

        expect(previewer.getPreviewCapabilities()).toMatchObject({ mode: 'wall', canRotate: true });
    });

    it('cycles an avatar through walk, dance, sit, lay, wave and stand', () => {
        const { previewer, internals, roomEngine } = makePreviewer(RoomObjectCategory.UNIT);

        internals._currentPreviewMode = 'avatar';

        previewer.cycleAvatarAction();
        expect(roomEngine.updateRoomObjectUserPosture).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, AvatarAction.POSTURE_WALK, '');

        previewer.cycleAvatarAction();
        expect(roomEngine.updateRoomObjectUserAction).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, RoomObjectVariable.FIGURE_DANCE, 1, null);

        previewer.cycleAvatarAction();
        expect(roomEngine.updateRoomObjectUserPosture).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, AvatarAction.POSTURE_SIT, '');
        expect(roomEngine.updateRoomObjectUserLocation).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, expect.objectContaining({ x: 2, y: 2, z: 0.55 }), expect.anything(), false, 0, expect.anything(), expect.any(Number));

        previewer.cycleAvatarAction();
        expect(roomEngine.updateRoomObjectUserPosture).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, AvatarAction.POSTURE_LAY, '');
        expect(roomEngine.updateRoomObjectUserLocation).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, expect.objectContaining({ x: 1, y: 1, z: 0 }), expect.anything(), false, 0, expect.anything(), expect.any(Number));

        previewer.cycleAvatarAction();
        expect(roomEngine.updateRoomObjectUserAction).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, RoomObjectVariable.FIGURE_EXPRESSION, AvatarAction.getExpressionId(AvatarAction.EXPRESSION_WAVE), null);

        previewer.cycleAvatarAction();
        expect(internals._currentAvatarAction).toBe(0);
        expect(roomEngine.updateRoomObjectUserPosture).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, AvatarAction.POSTURE_STAND, '');
    });

    it('skips avatar poses that are incompatible with the current direction', () => {
        const { previewer, internals, roomEngine } = makePreviewer(RoomObjectCategory.UNIT);

        internals._currentPreviewMode = 'avatar';
        internals._currentAvatarAction = 2;
        internals._currentAvatarDirection = 1;

        previewer.cycleAvatarAction();

        expect(internals._currentAvatarAction).toBe(5);
        expect(roomEngine.updateRoomObjectUserAction).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, RoomObjectVariable.FIGURE_EXPRESSION, AvatarAction.getExpressionId(AvatarAction.EXPRESSION_WAVE), null);
    });

    it('keeps avatar rotation on valid directions for directional poses', () => {
        const { previewer, internals, roomEngine } = makePreviewer(RoomObjectCategory.UNIT);

        internals._currentPreviewMode = 'avatar';
        internals._currentAvatarAction = 3;

        previewer.changeRoomObjectDirection(true);

        expect(internals._currentAvatarDirection).toBe(4);
        expect(roomEngine.updateRoomObjectUserLocation).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, expect.anything(), expect.anything(), false, 0, expect.objectContaining({ x: 180 }), 180);
    });

    it('keeps laying avatars on the two supported directions', () => {
        const { previewer, internals } = makePreviewer(RoomObjectCategory.UNIT);

        internals._currentPreviewMode = 'avatar';
        internals._currentAvatarAction = 4;
        internals._currentAvatarDirection = 2;

        previewer.changeRoomObjectDirection(true);
        expect(internals._currentAvatarDirection).toBe(0);

        previewer.changeRoomObjectDirection(false);
        expect(internals._currentAvatarDirection).toBe(2);
    });

    it('keeps sitting, laying and waving anchored to the same floor reference', () => {
        const { previewer, internals } = makePreviewer(RoomObjectCategory.UNIT);
        const floorReference = new Rectangle(-30, -110, 60, 120);

        internals._currentPreviewMode = 'avatar';
        internals._currentAvatarAction = 2;
        internals._currentPreviewRectangle = floorReference;

        previewer.cycleAvatarAction();
        expect(internals._currentPreviewRectangle).toBe(floorReference);

        previewer.cycleAvatarAction();
        expect(internals._currentPreviewRectangle).toBe(floorReference);

        previewer.cycleAvatarAction();
        expect(internals._currentPreviewRectangle).toBe(floorReference);
    });

    it('keeps a laying avatar anchored while rotating', () => {
        const { previewer, internals } = makePreviewer(RoomObjectCategory.UNIT);
        const floorReference = new Rectangle(-30, -110, 60, 120);

        internals._currentPreviewMode = 'avatar';
        internals._currentAvatarAction = 4;
        internals._currentAvatarDirection = 2;
        internals._currentPreviewRectangle = floorReference;

        previewer.changeRoomObjectDirection(true);

        expect(internals._currentPreviewRectangle).toBe(floorReference);
    });

    it('rotates floor furniture in both requested directions and refreshes the preview', () => {
        const { previewer, roomEngine } = makePreviewer();

        previewer.changeRoomObjectDirection(false);
        previewer.changeRoomObjectDirection(true);

        expect(roomEngine.objectEventHandler.getValidRoomObjectDirection).toHaveBeenNthCalledWith(1, expect.anything(), false);
        expect(roomEngine.objectEventHandler.getValidRoomObjectDirection).toHaveBeenNthCalledWith(2, expect.anything(), true);
        expect(roomEngine.updateRoomObjectFloor).toHaveBeenNthCalledWith(1, 77, RoomPreviewer.PREVIEW_OBJECT_ID, expect.anything(), expect.objectContaining({ x: 0 }), null, null);
        expect(roomEngine.updateRoomObjectFloor).toHaveBeenNthCalledWith(2, 77, RoomPreviewer.PREVIEW_OBJECT_ID, expect.anything(), expect.objectContaining({ x: 180 }), null, null);
    });

    it('mirrors wall furniture around the preview corner and preserves its visual center height', () => {
        const { previewer, internals, roomEngine, roomObject } = makePreviewer(RoomObjectCategory.WALL);

        internals._currentPreviewMode = 'wall';
        previewer.changeRoomObjectDirection(true);

        expect(roomObject.setDirection).toHaveBeenCalledWith(expect.objectContaining({ x: 180 }));
        expect(roomEngine.updateRoomObjectWallLocation).toHaveBeenCalledWith(
            77,
            RoomPreviewer.PREVIEW_OBJECT_ID,
            expect.objectContaining({ x: 2.3, y: 0.5, z: 1.35 })
        );
    });

    it('enables the invisible visualization layer when a furniture preview becomes available', () => {
        const { internals, roomObject } = makePreviewer();

        internals.onRoomObjectAdded({ roomId: 77, objectId: RoomPreviewer.PREVIEW_OBJECT_ID, category: RoomObjectCategory.FLOOR });

        expect(roomObject.model.setValue).toHaveBeenCalledWith('furniture_invisible_layer', 1);
    });

    it('centers wall furniture on the configured horizontal preview offset', () => {
        const { internals } = makePreviewer(RoomObjectCategory.WALL);

        internals._centerWallItems = true;
        internals._addViewOffset = new Point(4, 0);
        internals._currentPreviewRectangle = new Rectangle(-22, -100, 40, 200);

        expect(internals.getCanvasOffset(new Point(0, 10))).toEqual(expect.objectContaining({ x: 4, y: 10 }));
    });

    it('pins the preview to a fixed anchor instead of framing whatever is drawn in it', () => {
        const { previewer, internals } = makePreviewer();

        internals._currentPreviewRectangle = new Rectangle(-40, -180, 80, 200);
        internals._addViewOffset = new Point(7, 9);

        // Framing follows the object: its own box, a nudge that grows with its height, and
        // ten pixels a frame towards the result. Nothing lands twice on the same spot.
        expect(internals.getCanvasOffset(new Point(0, 0))).not.toEqual(expect.objectContaining({ x: 0, y: 0 }));

        previewer.previewAnchor = { x: 12, y: -34 };

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 12, y: -34 }));
        expect(internals.getCanvasOffset(new Point(500, 500))).toEqual(expect.objectContaining({ x: 12, y: -34 }));
        // Already there: nothing left to move.
        expect(internals.getCanvasOffset(new Point(12, -34))).toBeNull();

        previewer.previewAnchor = null;

        expect(internals.getCanvasOffset(new Point(0, 0))).not.toEqual(expect.objectContaining({ x: 12, y: -34 }));
    });

    it('keeps the anchored tile on the same pixel when the stage draws the room at twice the size', () => {
        const { previewer, internals, roomEngine } = makePreviewer();

        previewer.previewAnchor = { x: 12, y: -34 };
        internals._previewCanvasScale = 2;
        roomEngine.getRoomInstanceRenderingCanvasScale.mockReturnValue(2);

        // A 360x240 canvas magnified about its middle: the anchor doubles and the half
        // canvas the engine adds unscaled is taken back off.
        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: -156, y: -188 }));

        // The auto-fit has halved the canvas for an object too big for it: the anchor
        // follows the scale actually drawn, or the object lands half a canvas off.
        roomEngine.getRoomInstanceRenderingCanvasScale.mockReturnValue(1);

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 12, y: -34 }));
    });

    it('centres the object in the band in one step, with the anchor standing in until it is measured', () => {
        const { previewer, internals } = makePreviewer();

        previewer.previewAnchor = { x: 12, y: -34 };
        previewer.centerPreviewObject = true;

        // Nothing measured: the anchor.
        internals._currentPreviewRectangle = new Rectangle();

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 12, y: -34 }));

        // A box 80 wide and 200 tall whose middle sits 40 right of and 80 above the canvas
        // middle: the offset is what brings that middle back, no nudge and no easing.
        internals._currentPreviewRectangle = new Rectangle(0, -180, 80, 200);

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: -40, y: 80 }));
        expect(internals.getCanvasOffset(new Point(-40, 80))).toBeNull();

        // Cropped to the middle 160 of 240: still the middle of what is on screen.
        previewer.visibleCanvasHeight = 160;

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: -40, y: 80 }));

        // No anchor at all: the offset holds until there is a box to centre.
        previewer.previewAnchor = null;
        internals._currentPreviewRectangle = new Rectangle();

        expect(internals.getCanvasOffset(new Point(3, 4))).toBeNull();
    });

    it('lowers the anchor for an item tall enough to reach the top of the visible band', () => {
        const { previewer, internals } = makePreviewer();

        // A 240 tall canvas cropped to the middle 160: 40 rows hidden above and below.
        previewer.visibleCanvasHeight = 160;
        previewer.previewAnchor = { x: 0, y: 0 };

        // Reaches 10 rows past the top of the band, so it is centred in it: 30 free rows
        // above and below its own 100.
        internals._previewObjectBounds = new Rectangle(0, 30, 60, 100);

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 0, y: 40 }));

        // Taller than the band: it goes down as far as the rows under it allow and no further,
        // so what is left cut off is at the top rather than traded for the bottom.
        internals._previewObjectBounds = new Rectangle(0, -60, 60, 240);

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 0, y: 20 }));

        // Clears the edge on the anchored tile: the anchor is the offset, to the pixel.
        internals._previewObjectBounds = new Rectangle(0, 60, 60, 100);

        expect(internals.getCanvasOffset(new Point(0, 0))).toBeNull();

        // Nothing measured yet, or the whole canvas on screen: the anchor stands.
        internals._previewObjectBounds = new Rectangle(0, 30, 60, 100);
        previewer.visibleCanvasHeight = 240;

        expect(internals.getCanvasOffset(new Point(0, 0))).toBeNull();
    });

    it('raises the anchor for an item the band leaves at its bottom edge', () => {
        const { previewer, internals } = makePreviewer();

        // A phone band: the middle 80 of 240, rows 80 to 160. The anchored tile sits 49
        // rows under the canvas middle, so a flat item on it hangs out of the bottom.
        previewer.visibleCanvasHeight = 80;
        previewer.previewAnchor = { x: 0, y: 49 };
        internals._previewObjectBounds = new Rectangle(0, 100, 60, 30);

        // Centred in the band: 25 free rows above and below its own 30.
        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 0, y: 49 - 44 }));

        // Taller than the band but clear of its top: raised until its top meets the band's,
        // no further, so what is left cut off stays at the bottom this time.
        internals._previewObjectBounds = new Rectangle(0, 60, 60, 140);

        expect(internals.getCanvasOffset(new Point(0, 0))).toEqual(expect.objectContaining({ x: 0, y: 49 - 29 }));

        // Clears the bottom edge by more than the tolerance: the anchor, to the pixel.
        internals._previewObjectBounds = new Rectangle(0, 50, 60, 30);

        expect(internals.getCanvasOffset(new Point(0, 49))).toBeNull();
    });

    it('keeps the small scale until furniture has enough margin to grow without clipping', () => {
        const { internals, roomEngine } = makePreviewer();

        internals._currentPreviewScale = RoomPreviewer.SCALE_SMALL;
        internals._currentPreviewNeedsZoomOut = false;
        internals._currentPreviewRectangle = new Rectangle(0, 0, 230, 100);

        internals.validatePreviewSize(new Point(0, 0));

        expect(roomEngine.setRoomInstanceRenderingCanvasScale).not.toHaveBeenCalled();
        expect(internals._currentPreviewScale).toBe(RoomPreviewer.SCALE_SMALL);
    });

    it('changes furni state and disables automatic cycling', () => {
        const { previewer, internals, roomEngine } = makePreviewer();

        previewer.changeRoomObjectState();

        expect(internals._automaticStateChange).toBe(false);
        expect(roomEngine.changeObjectState).toHaveBeenCalledWith(77, RoomPreviewer.PREVIEW_OBJECT_ID, RoomObjectCategory.FLOOR);
    });

    it('lays a fill under the room only when a background colour is asked for', () => {
        const withFill = makePreviewer();
        const fill = makeFill();

        setUpCanvas(withFill.previewer, withFill.roomEngine, fill);
        withFill.previewer.backgroundColor = 0x123456;
        withFill.previewer.getRoomCanvas(360, 240);

        expect(fill).toMatchObject({ width: 360, height: 240, tint: 0x123456 });
        expect(fill.position.set).toHaveBeenLastCalledWith(0, 0);

        // The catalog puts a picture under the room instead, and an opaque colour over it
        // would hide it: null lays nothing, and drops a fill left from before.
        const transparent = makePreviewer();
        const dropped = makeFill();

        setUpCanvas(transparent.previewer, transparent.roomEngine, dropped);
        transparent.previewer.backgroundColor = null;
        transparent.previewer.getRoomCanvas(360, 240);

        expect(dropped.destroy).toHaveBeenCalledOnce();
        expect(dropped.width).toBe(0);
        expect((transparent.previewer as unknown as { _backgroundSprite: object })._backgroundSprite).toBeNull();
    });

    /**
     * Furniture layers declared `ink=ADD` - every furni that lights up - add their pixels
     * to what is behind them. Behind them there has to be the picture: a picture drawn
     * behind the canvas instead leaves them adding to nothing, which comes out as an
     * opaque black plate under the furni.
     */
    it('covers the canvas with the background picture, cropping it rather than squashing it', () => {
        const exact = makePreviewer();
        const exactFill = makeFill();

        exact.previewer.backgroundColor = null;
        setUpCanvas(exact.previewer, exact.roomEngine, exactFill, { width: 1152, height: 696 });
        exact.previewer.getRoomCanvas(576, 348);

        // The asset is cut to the canvas' own shape, so covering it is the same halving the
        // stage's CSS `cover` lands on: the two draw the same picture on the same pixels.
        expect(exactFill).toMatchObject({ width: 576, height: 348, tint: 0xFFFFFF });
        expect(exactFill.position.set).toHaveBeenLastCalledWith(0, 0);
        // And the room is left unmasked: a sprite mask has Pixi render it into a target of
        // its own, where the picture is not, which is the same nothing to add to.
        expect(exact.roomEngine.setRoomInstanceRenderingCanvasMask).toHaveBeenCalledWith(77, RoomPreviewer.PREVIEW_CANVAS_ID, false);

        const wider = makePreviewer();
        const widerFill = makeFill();

        wider.previewer.backgroundColor = null;
        setUpCanvas(wider.previewer, wider.roomEngine, widerFill, { width: 1152, height: 480 });
        wider.previewer.getRoomCanvas(576, 348);

        // 835.2 wide by the arithmetic, and drawn on whole pixels.
        expect(widerFill).toMatchObject({ width: 835, height: 348 });
        expect(widerFill.position.set).toHaveBeenLastCalledWith(-129, 0);

        // A stage drawing the room at twice the size magnifies the picture with it, about
        // the same centre, from the asset's own pixels rather than from the finished canvas.
        const zoomed = makePreviewer();
        const zoomedFill = makeFill();

        zoomed.previewer.backgroundColor = null;
        const display = setUpCanvas(zoomed.previewer, zoomed.roomEngine, zoomedFill, { width: 1152, height: 696 });
        zoomed.previewer.getRoomCanvas(576, 348);
        zoomed.roomEngine.getRoomInstanceRenderingCanvas.mockReturnValue({ master: display } as never);
        zoomed.previewer.previewCanvasScale = 2;

        expect(zoomedFill).toMatchObject({ width: 1152, height: 696 });
        expect(zoomedFill.position.set).toHaveBeenLastCalledWith(-288, -174);
    });

    /**
     * Shrunk by the GPU, the picture came out with its floor grout beaded wherever the
     * stage is not an exact halving of it - the inventory. It is shrunk on a 2d canvas
     * instead, to the size it is drawn at, and laid one pixel on one.
     */
    it('hands the GPU the background picture already at the size it is drawn at', () => {
        const canvases: { width: number; height: number; drawImage: ReturnType<typeof vi.fn> }[] = [];
        const createElement = vi.spyOn(document, 'createElement').mockImplementation(() => {
            const drawImage = vi.fn();
            const canvas = { width: 0, height: 0, drawImage, getContext: () => ({ drawImage }) };

            canvases.push(canvas);

            return canvas as never;
        });

        onTestFinished(() => createElement.mockRestore());

        const image = {};
        const picture = { width: 1152, height: 696, source: { resource: image } };
        const sizeOf = (texture: object) => {
            const { width, height } = texture as { width: number; height: number };

            return [ width, height ];
        };
        const { previewer, roomEngine } = makePreviewer();
        const fill = makeFill();

        previewer.backgroundColor = null;
        const display = setUpCanvas(previewer, roomEngine, fill, picture);
        previewer.getRoomCanvas(338, 220);

        // Room scale, the pet and bot stage: halved while that leaves enough, then down
        // to the size on screen.
        expect(canvases.map(({ width, height }) => [ width, height ])).toEqual([ [ 576, 348 ], [ 364, 220 ] ]);
        expect(canvases[0].drawImage).toHaveBeenCalledWith(image, 0, 0, 1152, 696, 0, 0, 576, 348);
        expect(canvases[1].drawImage).toHaveBeenCalledWith(canvases[0], 0, 0, 576, 348, 0, 0, 364, 220);
        expect(sizeOf(fill.texture)).toEqual([ 364, 220 ]);
        expect(fill).toMatchObject({ width: 364, height: 220 });
        expect(fill.position.set).toHaveBeenLastCalledWith(-13, 0);

        // Twice that, the furni stage: more than half the picture, so one step, and the
        // texture of the size before is let go.
        const released = vi.spyOn(fill.texture as { destroy(destroySource: boolean): void }, 'destroy').mockImplementation(() => undefined);

        roomEngine.getRoomInstanceRenderingCanvas.mockReturnValue({ master: display } as never);
        previewer.previewCanvasScale = 2;

        expect(canvases).toHaveLength(3);
        expect(canvases[2].drawImage).toHaveBeenCalledWith(image, 0, 0, 1152, 696, 0, 0, 728, 440);
        expect(sizeOf(fill.texture)).toEqual([ 728, 440 ]);
        expect(fill.position.set).toHaveBeenLastCalledWith(-195, -110);
        expect(released).toHaveBeenCalledWith(true);

        // At its own size there is nothing to shrink, and the picture is drawn as it is.
        const exact = makePreviewer();
        const exactFill = makeFill();

        exact.previewer.backgroundColor = null;
        setUpCanvas(exact.previewer, exact.roomEngine, exactFill, picture);
        exact.previewer.getRoomCanvas(1152, 696);

        expect(exactFill.texture).toBe(picture);
        expect(canvases).toHaveLength(3);
    });

    it('keeps a fractional device-ratio scale instead of letting the room engine floor it to 1', () => {
        const { previewer, roomEngine } = makePreviewer();

        previewer.previewCanvasScale = 1.25;

        expect(roomEngine.setRoomInstanceRenderingCanvasScale).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_CANVAS_ID, 1.25, null, null, false, true);
    });

    it('applies explicit zoom in and out without an automatic-size lock overriding the choice', () => {
        const { previewer, internals, roomEngine } = makePreviewer();

        previewer.zoomOut();
        expect(internals._currentPreviewNeedsZoomOut).toBe(true);
        expect(roomEngine.setRoomInstanceRenderingCanvasScale).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_CANVAS_ID, 0.5, null, null, false, true);

        previewer.zoomIn();
        expect(internals._currentPreviewNeedsZoomOut).toBe(false);
        expect(roomEngine.setRoomInstanceRenderingCanvasScale).toHaveBeenLastCalledWith(77, RoomPreviewer.PREVIEW_CANVAS_ID, 1, null, null, false, true);
    });
});
