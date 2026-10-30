import { describe, expect, it } from 'vitest';
import { IgnoredUsersManager } from './IgnoredUsersManager';

type Internals = { onIgnoreResultEvent(event: unknown): void; _ignoredUsers: string[] };

const result = (name: string, value: number) => ({ getParser: () => ({ name, result: value }) });

describe('IgnoredUsersManager full-list result', () =>
{
    it('drops the oldest entry only when the user was really added', () =>
    {
        const manager = new IgnoredUsersManager();
        const internals = manager as unknown as Internals;
        internals._ignoredUsers = [ 'a', 'b', 'c' ];

        internals.onIgnoreResultEvent(result('b', 2));
        expect(internals._ignoredUsers).toEqual([ 'a', 'b', 'c' ]);

        internals.onIgnoreResultEvent(result('d', 2));
        expect(internals._ignoredUsers).toEqual([ 'b', 'c', 'd' ]);
        expect(manager.isIgnored('a')).toBe(false);
    });
});
