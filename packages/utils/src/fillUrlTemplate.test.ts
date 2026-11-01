import { describe, expect, it } from 'vitest';
import { fillUrlTemplate } from './UrlTemplate';

describe('fillUrlTemplate', () =>
{
    it('encodes the value so it cannot leave the path or add a query', () =>
    {
        expect(fillUrlTemplate('https://h/badges/%badgename%.gif', '%badgename%', '../../x?y=1#z'))
            .toBe('https://h/badges/..%2F..%2Fx%3Fy%3D1%23z.gif');
    });

    it('inserts the value as written, not as a replacement pattern', () =>
    {
        expect(fillUrlTemplate('/b/%badgename%', '%badgename%', 'A$&B')).toBe('/b/A%24%26B');
    });

    it('tolerates a missing template or value', () =>
    {
        expect(fillUrlTemplate(null, '%x%', 'v')).toBe('');
        expect(fillUrlTemplate('/%x%', '%x%', null)).toBe('/');
    });
});
