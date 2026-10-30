import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigurationManager } from './ConfigurationManager';

describe('ConfigurationManager.init', () =>
{
    afterEach(() =>
    {
        vi.unstubAllGlobals();
        delete (window as any).NitroConfig;
    });

    it('says that config.urls is missing instead of failing on it', async () =>
    {
        (window as any).NitroConfig = { 'some.key': 1 };
        vi.stubGlobal('fetch', vi.fn());

        await expect(new ConfigurationManager().init()).rejects.toThrow('No config.urls defined');
    });
});

describe('ConfigurationManager.setValue', () =>
{
    it('refuses a key that would reach Object.prototype', () =>
    {
        const manager = new ConfigurationManager();

        manager.setValue('__proto__.polluted', 'yes');
        manager.setValue('constructor.prototype.polluted', 'yes');

        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
        expect(manager.getValue('__proto__.polluted', null)).toBeNull();
    });

    it('still sets a nested key', () =>
    {
        const manager = new ConfigurationManager();

        manager.setValue('loader.waiting', 'yes');

        expect(manager.getValue('loader.waiting')).toBe('yes');
    });
});
