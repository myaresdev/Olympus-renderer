import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export const aliases = {
    '@olympus/api': resolve(__dirname, 'packages/api/src'),
    '@olympus/assets': resolve(__dirname, 'packages/assets/src'),
    '@olympus/avatar': resolve(__dirname, 'packages/avatar/src'),
    '@olympus/camera': resolve(__dirname, 'packages/camera/src'),
    '@olympus/communication': resolve(__dirname, 'packages/communication/src'),
    '@olympus/configuration': resolve(__dirname, 'packages/configuration/src'),
    '@olympus/events': resolve(__dirname, 'packages/events/src'),
    '@olympus/localization': resolve(__dirname, 'packages/localization/src'),
    '@olympus/room': resolve(__dirname, 'packages/room/src'),
    '@olympus/session': resolve(__dirname, 'packages/session/src'),
    '@olympus/sound': resolve(__dirname, 'packages/sound/src'),
    '@olympus/utils': resolve(__dirname, 'packages/utils/src')
};

export default defineConfig({
    test: {
        globals: true,
        environment: 'jsdom',
        include: ['packages/**/*.{test,spec}.{js,ts}', 'src/**/*.{test,spec}.{js,ts}'],
        exclude: ['**/node_modules/**', '**/dist/**', '**/*.e2e.test.ts'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            include: ['packages/*/src/**/*.ts'],
            exclude: [
                '**/node_modules/**',
                '**/dist/**',
                '**/*.d.ts',
                '**/index.ts',
                '**/*.test.ts',
                '**/*.spec.ts'
            ]
        },
        alias: aliases
    },
    resolve: {
        alias: aliases
    }
});
