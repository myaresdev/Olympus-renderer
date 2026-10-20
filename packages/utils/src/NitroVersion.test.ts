import { describe, expect, it } from 'vitest';
import { NitroVersion } from './NitroVersion';

describe('NitroVersion', () =>
{
    it('uses the fork semver for UI and renderer', () =>
    {
        expect(NitroVersion.UI_VERSION).toBe('1.0.0');
        expect(NitroVersion.RENDERER_VERSION).toBe('1.0.0');
    });

    it('keeps the Nitro protocol release for the emulator handshake', () =>
    {
        expect(NitroVersion.CLIENT_RELEASE).toBe('NITRO-3-6-0');
    });
});
