import { describe, expect, it, vi } from 'vitest';

vi.mock('@olympus/configuration', () => ({ GetConfiguration: () => ({ getValue: () => '/effect/%libname%.nitro' }) }));

import { AvatarRenderEffectLibraryEvent, GetEventDispatcher, NitroEventType } from '@olympus/events';
import { EffectAssetDownloadManager } from './EffectAssetDownloadManager';

type Internals = {
    processEffectMap: (data: unknown) => void;
    onLibraryLoaded: (event: AvatarRenderEffectLibraryEvent) => void;
};

const setup = () =>
{
    const collections = new Map<string, unknown>();
    const assets = {
        getCollection: (name: string) => collections.get(name) ?? null,
        downloadAsset: vi.fn(async (url: string) =>
        {
            const name = url.replace('/effect/', '').replace('.nitro', '');

            collections.set(name, { data: { animations: { a: { name: 'fx.600', sprites: [], frames: [] }, b: { name: 'fx.601', sprites: [], frames: [] } } } });

            return true;
        })
    };
    const registerAnimation = vi.fn();
    const manager = new EffectAssetDownloadManager(assets as never, { registerAnimation } as never);
    const internals = manager as unknown as Internals;
    const onLoaded = (event: AvatarRenderEffectLibraryEvent) => internals.onLibraryLoaded(event);

    GetEventDispatcher().addEventListener(NitroEventType.AVATAR_EFFECT_DOWNLOADED, onLoaded);

    internals.processEffectMap([
        { id: '600', lib: 'Car', type: 'fx', revision: 1 },
        { id: '601', lib: 'Car', type: 'fx', revision: 1 },
        { id: '700', lib: 'Other', type: 'fx', revision: 1 }
    ]);

    const done = () => GetEventDispatcher().removeEventListener(NitroEventType.AVATAR_EFFECT_DOWNLOADED, onLoaded);

    return { manager, assets, registerAnimation, done };
};

const listener = () => ({ disposed: false, resetEffect: vi.fn() });

describe('effects that share a library', () =>
{
    it('are all pending until the library is loaded, then all ready', async () =>
    {
        const { manager, assets, done } = setup();

        expect(manager.isAvatarEffectReady(600)).toBe(false);
        expect(manager.isAvatarEffectReady(601)).toBe(false);

        manager.downloadAvatarEffect(600, listener() as never);
        await new Promise(resolve => setTimeout(resolve, 0));
        done();

        expect(assets.downloadAsset).toHaveBeenCalledTimes(1);
        expect(manager.isAvatarEffectReady(600)).toBe(true);
        expect(manager.isAvatarEffectReady(601)).toBe(true);
        expect(manager.isAvatarEffectReady(700)).toBe(false);
    });

    it('download once and wake every effect waiting for it', async () =>
    {
        const { manager, assets, registerAnimation, done } = setup();
        const first = listener();
        const second = listener();

        manager.downloadAvatarEffect(600, first as never);
        manager.downloadAvatarEffect(601, second as never);
        await new Promise(resolve => setTimeout(resolve, 0));
        done();

        expect(assets.downloadAsset).toHaveBeenCalledTimes(1);
        expect(first.resetEffect).toHaveBeenCalledWith(600);
        expect(second.resetEffect).toHaveBeenCalledWith(601);
        expect(registerAnimation).toHaveBeenCalledTimes(1);
    });

    it('need no download for a second state once the first is loaded', async () =>
    {
        const { manager, assets, done } = setup();

        manager.downloadAvatarEffect(600, listener() as never);
        await new Promise(resolve => setTimeout(resolve, 0));
        done();

        const later = listener();

        manager.downloadAvatarEffect(601, later as never);

        expect(assets.downloadAsset).toHaveBeenCalledTimes(1);
        expect(later.resetEffect).toHaveBeenCalledWith(601);
    });
});
