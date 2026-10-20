import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NitroLogger } from './NitroLogger';

describe('NitroLogger', () =>
{
    let logSpy: ReturnType<typeof vi.spyOn>;
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() =>
    {
        logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
        warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        NitroLogger.CONSOLE_ENABLED = false;
        NitroLogger.LOG_DEBUG = true;
        NitroLogger.LOG_EVENTS = true;
        NitroLogger.LOG_PACKETS = true;
        NitroLogger.LOG_WARN = true;
    });

    afterEach(() =>
    {
        vi.restoreAllMocks();
    });

    it('stays silent while the console master switch is off', () =>
    {
        NitroLogger.log('a');
        NitroLogger.events('b');
        NitroLogger.packets('c');

        expect(logSpy).not.toHaveBeenCalled();
    });

    it('prints debug, events and packets once the master switch is on', () =>
    {
        NitroLogger.CONSOLE_ENABLED = true;

        NitroLogger.log('a');
        NitroLogger.events('b');
        NitroLogger.packets('c');

        expect(logSpy).toHaveBeenCalledTimes(3);
        expect(logSpy).toHaveBeenCalledWith('[Olympus]', 'a');
    });

    it('still honours the per-channel flags when the master switch is on', () =>
    {
        NitroLogger.CONSOLE_ENABLED = true;
        NitroLogger.LOG_DEBUG = false;

        NitroLogger.log('a');

        expect(logSpy).not.toHaveBeenCalled();
    });

    it('does not gate warnings behind the master switch', () =>
    {
        NitroLogger.warn('w');

        expect(warnSpy).toHaveBeenCalledWith('[Olympus]', 'w');
    });
});

describe('NitroVersion.sayHello', () =>
{
    it('prints the banner only once per session', async () =>
    {
        const { NitroVersion } = await import('./NitroVersion');
        const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

        NitroVersion.sayHello();
        NitroVersion.sayHello();

        expect(logSpy).toHaveBeenCalledTimes(1);
        vi.restoreAllMocks();
    });
});
