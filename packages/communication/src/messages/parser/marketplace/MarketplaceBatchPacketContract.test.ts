import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { MarketplaceCancelAllOffersResultEvent, MarketplaceClearOwnHistoryResultEvent } from '../../incoming/marketplace';
import { CancelAllMarketplaceOffersMessageComposer, ClearOwnMarketplaceHistoryMessageComposer, MakeMultipleOffersMessageComposer } from '../../outgoing/marketplace';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { MarketplaceCancelAllOffersResultParser } from './MarketplaceCancelAllOffersResultParser';
import { MarketplaceClearOwnHistoryResultParser } from './MarketplaceClearOwnHistoryResultParser';

class TestWrapper
{
    constructor(private reader: BinaryReader)
    {}
    readInt()
    {
        return this.reader.readInt();
    }
    readBoolean()
    {
        return this.reader.readByte() === 1;
    }
    get bytesAvailable()
    {
        return this.reader.remaining() > 0;
    }
}

describe('marketplace batch packet contract', () =>
{
    it('uses the official headers and registers every request and response', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.MARKETPLACE_CANCEL_ALL_OFFERS).toBe(1228);
        expect(OutgoingHeader.MARKETPLACE_CLEAR_OWN_HISTORY).toBe(2058);
        expect(OutgoingHeader.MARKETPLACE_SELL_MULTIPLE_ITEMS).toBe(1551);
        expect(IncomingHeader.MARKETPLACE_CANCEL_ALL_RESULT).toBe(1949);
        expect(IncomingHeader.MARKETPLACE_CLEAR_OWN_HISTORY_RESULT).toBe(175);

        expect(messages.composers.get(1228)).toBe(CancelAllMarketplaceOffersMessageComposer);
        expect(messages.composers.get(2058)).toBe(ClearOwnMarketplaceHistoryMessageComposer);
        expect(messages.composers.get(1551)).toBe(MakeMultipleOffersMessageComposer);
        expect(messages.events.get(1949)).toBe(MarketplaceCancelAllOffersResultEvent);
        expect(messages.events.get(175)).toBe(MarketplaceClearOwnHistoryResultEvent);
    });

    it('serializes the request bodies as the official composers do', () =>
    {
        expect(new CancelAllMarketplaceOffersMessageComposer().getMessageArray()).toEqual([]);
        expect(new ClearOwnMarketplaceHistoryMessageComposer(3).getMessageArray()).toEqual([ 3 ]);
        expect(new MakeMultipleOffersMessageComposer(25, 1, [ 7, 8, 9 ]).getMessageArray()).toEqual([ 25, 1, 3, 7, 8, 9 ]);
        expect(new MakeMultipleOffersMessageComposer(25, 2, null).getMessageArray()).toEqual([ 25, 2, 0 ]);
    });

    it('parses the cancel-all result as counted ids then the success flag', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(2); writer.writeInt(11); writer.writeInt(12); writer.writeByte(1);

        const parser = new MarketplaceCancelAllOffersResultParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.offerIds).toEqual([ 11, 12 ]);
        expect(parser.success).toBe(true);
    });

    it('parses the clear-history result as a single flag', () =>
    {
        const writer = new BinaryWriter();
        writer.writeByte(0);

        const parser = new MarketplaceClearOwnHistoryResultParser();
        expect(parser.flush()).toBe(true);
        expect(parser.parse(new TestWrapper(new BinaryReader(writer.getBuffer())) as any)).toBe(true);
        expect(parser.success).toBe(false);
    });
});
