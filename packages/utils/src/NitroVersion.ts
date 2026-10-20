export class NitroVersion
{
    public static RENDERER_VERSION: string = '1.0.0';
    public static UI_VERSION: string = '1.0.0';
    // Protocol id sent in the handshake; the emulator whitelists it (client.release.allowed), so it stays on the Nitro base, not the product version
    public static CLIENT_RELEASE: string = 'NITRO-3-6-0';

    private static _greeted: boolean = false;

    public static sayHello(): void
    {
        if(NitroVersion._greeted) return;

        NitroVersion._greeted = true;

        if(navigator.userAgent.toLowerCase().indexOf('chrome') > -1)
        {
            // Mirrors .nitro-catalog-standard-buy-button: 100deg --ui-accent-strong -> --ui-accent-light, --ui-accent-text,
            // 3px white ring (--ui-pill-ring) and a dark outline. DevTools re-applies %c styles longhand by longhand and
            // drops any list containing `initial`, so every layer spells out all its background longhands and the ring is
            // the padding (3px) painted white under a content-box gradient; horizontal room comes from the spaces in the text.
            const pill = [
                'color: #3d2c00',
                'font: 900 13px/34px system-ui, "Segoe UI", Ubuntu, sans-serif',
                'padding: 3px',
                'border: 1px solid #3d2c00',
                'border-radius: 999px',
                'background: '
                    + 'linear-gradient(100deg, #f7b904 0%, #fee156 100%) 0 0 / 100% 100% no-repeat scroll content-box content-box, '
                    + 'linear-gradient(#fff, #fff) 0 0 / 100% 100% no-repeat scroll padding-box padding-box'
            ].join('; ') + ';';
            const args = [
                `\n%c       OLYMPUS  ·  UI ${NitroVersion.UI_VERSION}  ·  Renderer ${NitroVersion.RENDERER_VERSION}       %c\n`,
                pill,
                'background: transparent;'
            ];

            self.console.log(...args);
        }
        else if(self.console)
        {
            self.console.log(`Olympus UI ${NitroVersion.UI_VERSION} - Renderer ${NitroVersion.RENDERER_VERSION}`);
        }
    }
}
