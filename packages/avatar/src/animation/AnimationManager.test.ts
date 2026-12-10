import { IAssetAnimation } from '@olympus/api';
import { describe, expect, it } from 'vitest';
import { AvatarImage } from '../AvatarImage';
import { AvatarStructure } from '../AvatarStructure';
import { AnimationManager } from './AnimationManager';

const structure = { getActionDefinition: (): null => null } as unknown as AvatarStructure;

const car: IAssetAnimation = {
    name: 'fx.600',
    sprites: [ { id: 'body', member: 'body' }, { id: 'wheels', member: 'wheels' } ],
    frames: [ { fxs: [ { id: 'body', frame: 0 }, { id: 'wheels', frame: 0 } ] } ],
    overrides: [
        {
            name: 'gwdrive',
            override: 'mv',
            frames: [
                { fxs: [ { id: 'wheels', frame: 0 } ] },
                { fxs: [ { id: 'wheels', frame: 1 } ] },
                { fxs: [ { id: 'wheels', frame: 2 } ] },
                { fxs: [ { id: 'wheels', frame: 3 } ] }
            ]
        }
    ]
} as unknown as IAssetAnimation;

const createManager = (): AnimationManager =>
{
    const manager = new AnimationManager();

    manager.registerAnimation(structure, { car });

    return manager;
};

describe('effect sprite frames with an action override', () =>
{
    it('uses the default frames when no overriding action is given', () =>
    {
        const manager = createManager();

        expect([ 0, 1, 2, 3 ].map(frame => manager.getLayerData('fx.600', frame, 'wheels').animationFrame)).toEqual([ 0, 0, 0, 0 ]);
    });

    it('cycles the override frames for a sprite the override names', () =>
    {
        const manager = createManager();

        expect([ 0, 1, 2, 3, 4 ].map(frame => manager.getLayerData('fx.600', frame, 'wheels', 'gwdrive').animationFrame)).toEqual([ 0, 1, 2, 3, 0 ]);
    });

    it('keeps the default frame for a sprite the override does not name', () =>
    {
        const manager = createManager();

        expect(manager.getLayerData('fx.600', 2, 'body', 'gwdrive').animationFrame).toBe(0);
        expect(manager.getLayerData('fx.600', 2, 'body', 'unknown')).not.toBeNull();
        expect(manager.getLayerData('fx.999', 0, 'wheels', 'gwdrive')).toBeNull();
    });
});

describe('avatar image picks the override from its current actions', () =>
{
    const createImage = (actionTypes: string[], frameCounter: number): AvatarImage =>
    {
        const manager = createManager();
        const image = Object.create(AvatarImage.prototype);

        image._frameCounter = frameCounter;
        // fresh action objects, as after an append that changed nothing: no overridingAction set on them
        image._sortedActions = actionTypes.map(actionType => ({ actionType, actionParameter: '', overridingAction: null }));
        image._structure = {
            getAnimation: (name: string) => manager.getAnimation(name),
            getBodyPartData: (name: string, frame: number, spriteId: string, actionName: string) => manager.getLayerData(name, frame, spriteId, actionName)
        };

        return image;
    };

    const wheels = { id: 'wheels', animation: { id: 'fx.600' } } as never;

    it('spins the wheels while walking', () =>
    {
        expect([ 0, 1, 2, 3 ].map(frame => createImage([ 'mv', 'fx' ], frame).getLayerData(wheels).animationFrame)).toEqual([ 0, 1, 2, 3 ]);
    });

    it('holds the wheels still while standing', () =>
    {
        expect([ 0, 1, 2, 3 ].map(frame => createImage([ 'std', 'fx' ], frame).getLayerData(wheels).animationFrame)).toEqual([ 0, 0, 0, 0 ]);
    });
});

describe('a library with several effects', () =>
{
    it('registers every animation it holds, each under its own name', () =>
    {
        const manager = new AnimationManager();
        const lights = { ...car, name: 'fx.601' } as unknown as IAssetAnimation;

        expect(manager.registerAnimation(structure, { car, lights })).toBe(true);
        expect(manager.getAnimation('fx.600')).not.toBeNull();
        expect(manager.getAnimation('fx.601')).not.toBeNull();
        expect(manager.getAnimation('fx.601')).not.toBe(manager.getAnimation('fx.600'));
    });

    it('registers nothing from an empty library', () =>
    {
        expect(new AnimationManager().registerAnimation(structure, {})).toBe(false);
    });
});
