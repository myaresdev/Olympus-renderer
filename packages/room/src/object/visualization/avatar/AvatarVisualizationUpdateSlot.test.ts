import { describe, expect, it } from 'vitest';
import { AvatarVisualization } from './AvatarVisualization';

type Internals = {
    _lastUpdate: number;
    updateModelCounter: number;
    object: { model: { updateCounter: number } };
    takeUpdateSlot(time: number): boolean;
};

const avatar = (lastUpdate: number, seenCounter: number, modelCounter: number) =>
{
    const visualization = Object.create(AvatarVisualization.prototype) as unknown as Internals;

    Object.assign(visualization, {
        _lastUpdate: lastUpdate,
        updateModelCounter: seenCounter,
        object: { model: { updateCounter: modelCounter } }
    });

    return visualization;
};

describe('AvatarVisualization update slot', () =>
{
    it('waits for the next slot while the model is unchanged', () =>
    {
        const visualization = avatar(1000, 7, 7);

        expect(visualization.takeUpdateSlot(1020)).toBe(false);
        expect(visualization._lastUpdate).toBe(1000);
        expect(visualization.takeUpdateSlot(1041)).toBe(true);
        expect(visualization._lastUpdate).toBe(1041);
    });

    it('redraws at once when the model changed (an effect given), inside the 41 ms window', () =>
    {
        const visualization = avatar(1000, 7, 8);

        expect(visualization.takeUpdateSlot(1010)).toBe(true);
        expect(visualization._lastUpdate).toBe(1041);
    });

    it('after a long pause a model change starts the window from now', () =>
    {
        const visualization = avatar(1000, 7, 8);

        expect(visualization.takeUpdateSlot(5000)).toBe(true);
        expect(visualization._lastUpdate).toBe(5000);
    });
});
