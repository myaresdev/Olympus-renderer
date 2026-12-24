import { MouseEventType, RoomObjectOperationType } from '@olympus/api';
import { describe, expect, it, vi } from 'vitest';
import { RoomEngine } from './RoomEngine';

vi.mock('./GetRoomMessageHandler', () => ({
    GetRoomMessageHandler: () => ({})
}));

vi.mock('./GetRoomEngine', () => ({
    GetRoomEngine: () => null
}));

const createEngine = (operation: string) =>
{
    const handleMouseEvent = vi.fn((..._args: unknown[]) => true);
    const engine = Object.create(RoomEngine.prototype) as RoomEngine;

    Object.assign(engine, {
        _activeRoomId: 42,
        _activeRoomIsDragged: false,
        _activeRoomWasDragged: false,
        _activeRoomDragX: 0,
        _activeRoomDragY: 0,
        _activeRoomDragStartX: 0,
        _activeRoomDragStartY: 0,
        _activeRoomActiveCanvasMouseX: 0,
        _activeRoomActiveCanvasMouseY: 0,
        _roomAllowsDragging: true,
        _roomSessionManager: { getSession: () => null },
        _areaSelectionManager: { areaSelectionState: null, finishSelecting: () => false },
        getRoomInstanceRenderingCanvas: () => ({ handleMouseEvent }),
        getRenderingCanvasOverlay: () => null,
        getOverlayIconSprite: () => null,
        getRoomInstanceData: () => null,
        getSelectedRoomObjectData: () => (operation ? { operation } : null)
    });

    const send = (type: string, x: number, y: number, isTouch?: boolean) => engine.dispatchMouseEvent(1, x, y, type, false, false, false, false, isTouch);

    const pressAndDrag = (isTouch?: boolean) =>
    {
        send(MouseEventType.MOUSE_MOVE, 100, 100, isTouch);
        send(MouseEventType.MOUSE_DOWN, 100, 100, isTouch);
        send(MouseEventType.MOUSE_MOVE, 140, 100, isTouch);
        send(MouseEventType.MOUSE_MOVE, 160, 100, isTouch);
    };

    const release = (x: number, isTouch?: boolean) =>
    {
        send(MouseEventType.MOUSE_UP, x, 100, isTouch);
        send(MouseEventType.MOUSE_CLICK, x, 100, isTouch);
    };

    const pannedBy = () => (engine as unknown as { _activeRoomDragX: number })._activeRoomDragX;
    const clicksForwarded = () => handleMouseEvent.mock.calls.filter(call => call[2] === MouseEventType.MOUSE_CLICK).length;

    return { pressAndDrag, release, pannedBy, clicksForwarded };
};

describe('RoomEngine room dragging while a furni is placed or moved', () =>
{
    it.each([
        RoomObjectOperationType.OBJECT_PLACE,
        RoomObjectOperationType.OBJECT_MOVE
    ])('pans the room on a mouse drag and swallows the click that ends it (%s)', operation =>
    {
        const { pressAndDrag, release, pannedBy, clicksForwarded } = createEngine(operation);

        pressAndDrag();

        expect(pannedBy()).toBe(20);

        release(160);

        expect(clicksForwarded()).toBe(0);
    });

    it('still places the furni on a mouse click that did not drag', () =>
    {
        const { release, pannedBy, clicksForwarded } = createEngine(RoomObjectOperationType.OBJECT_PLACE);

        release(100);

        expect(pannedBy()).toBe(0);
        expect(clicksForwarded()).toBe(1);
    });

    it.each([
        RoomObjectOperationType.OBJECT_PLACE,
        RoomObjectOperationType.OBJECT_MOVE,
        RoomObjectOperationType.OBJECT_MOVE_TO
    ])('keeps the room still when a finger drags the furni (%s)', operation =>
    {
        const { pressAndDrag, release, pannedBy, clicksForwarded } = createEngine(operation);

        pressAndDrag(true);

        expect(pannedBy()).toBe(0);

        release(160, true);

        expect(clicksForwarded()).toBe(1);
    });

    it('pans the room on a finger drag when no furni is held', () =>
    {
        const { pressAndDrag, pannedBy } = createEngine(null);

        pressAndDrag(true);

        expect(pannedBy()).toBe(20);
    });
});
