import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { CreditsChallengeEvent } from '../../incoming/credits';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { CreditsResponseComposer } from '../../outgoing/credits';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { CreditsChallengeParser } from './CreditsChallengeParser';

class TestWrapper
{
    constructor(private reader: BinaryReader)
    {}
    readString()
    {
        const length = this.reader.readShort();

        return this.reader.readBytes(length).toString('utf8');
    }
}

describe('credits packet contract', () =>
{
    it('uses header 9460 both ways and registers event and composer', () =>
    {
        const messages = new OlympusMessages();

        expect(IncomingHeader.CREDITS_CHALLENGE).toBe(9460);
        expect(OutgoingHeader.CREDITS_RESPONSE).toBe(9460);
        expect(messages.events.get(9460)).toBe(CreditsChallengeEvent);
        expect(messages.composers.get(9460)).toBe(CreditsResponseComposer);
    });

    it('reads the nonce string and sends the answer as a single string', () =>
    {
        const writer = new BinaryWriter();

        writer.writeString('0123456789abcdef');

        const parser = new CreditsChallengeParser();

        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.nonce).toBe('0123456789abcdef');
        expect(parser.flush()).toBe(true);
        expect(parser.nonce).toBe('');

        expect(new CreditsResponseComposer('abc').getMessageArray()).toEqual([ 'abc' ]);
    });
});
