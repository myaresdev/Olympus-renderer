import { BinaryReader } from '@olympus/utils';
import { afterEach, describe, expect, it } from 'vitest';
import { EvaWireDataWrapper } from '../../codec/evawire/EvaWireDataWrapper';
import { PROTOCOL_DIALECT_ARCTURUS, PROTOCOL_DIALECT_POLARIS, SetProtocolDialectOverride } from '../../codec/ProtocolDialect';
import { CatalogIndexMessageParser } from './catalog/CatalogIndexMessageParser';
import { CatalogPageMessageParser } from './catalog/CatalogPageMessageParser';
import { FurnitureFloorDataParser } from './room/furniture/floor/FurnitureFloorDataParser';
import { RoomUnitChatParser } from './room/unit/chat/RoomUnitChatParser';
import { RoomUnitParser } from './room/unit/RoomUnitParser';

class PacketWriter
{
    private readonly _bytes: number[] = [];

    public byte(value: number): this
    {
        this._bytes.push(value & 0xff);

        return this;
    }

    public int(value: number): this
    {
        this._bytes.push((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff);

        return this;
    }

    public string(value: string): this
    {
        const encoded = new TextEncoder().encode(value);

        this._bytes.push((encoded.length >>> 8) & 0xff, encoded.length & 0xff, ...encoded);

        return this;
    }

    public wrap(): EvaWireDataWrapper
    {
        return new EvaWireDataWrapper(0, new BinaryReader(Uint8Array.from(this._bytes).buffer));
    }
}

const writeCatalogNode = (writer: PacketWriter, polaris: boolean, pageId: number, name: string, children: number): PacketWriter =>
{
    writer.byte(1).int(0).int(pageId);

    if(polaris) writer.int(-1);

    return writer.string(name).string(name + ' caption').int(0).int(children);
};

const createCatalogIndex = (polaris: boolean): EvaWireDataWrapper =>
{
    const writer = new PacketWriter();

    writeCatalogNode(writer, polaris, -1, 'root', 1);
    writeCatalogNode(writer, polaris, 7, 'furni', 0);

    return writer.byte(0).string('NORMAL').wrap();
};

const writeRoomUser = (writer: PacketWriter, polaris: boolean, id: number, name: string): PacketWriter =>
{
    writer.int(id).string(name).string('motto');

    if(polaris) writer.int(0).int(0).int(0).int(0);

    writer.string('hr-100').int(id).int(3).int(4).string('0.0').int(2).int(1);
    writer.string('M').int(-1).int(-1).string('').string('').int(10).byte(1);

    if(polaris)
    {
        writer.string('').string('').string('').string('').string('').string('').string('icon-prefix-name');
        writer.string('unknown').int(0).int(0);
    }

    return writer;
};

const createRoomUsers = (polaris: boolean): EvaWireDataWrapper =>
{
    const writer = new PacketWriter().int(2);

    writeRoomUser(writer, polaris, 1, 'first');
    writeRoomUser(writer, polaris, 2, 'second');

    return writer.wrap();
};

const createFloorItem = (polaris: boolean): EvaWireDataWrapper =>
{
    const writer = new PacketWriter()
        .int(55).int(13).int(3).int(4).int(2).string('0.0').string('1.0').int(1)
        .int(0).string('2')
        .int(-1).int(1).int(9);

    if(polaris) writer.int(1).int(1).int(0).int(0).int(1).int(1).int(0);

    return writer.wrap();
};

const writeCatalogOffer = (writer: PacketWriter, polaris: boolean, offerId: number, name: string): PacketWriter =>
{
    writer.int(offerId).string(name).byte(0).int(3).int(0).int(0).byte(1);
    writer.int(1).string('s').int(offerId + 100).string('').int(1).byte(0);
    writer.int(0).byte(0).byte(0).string(name + '.png');

    if(polaris) writer.string('').byte(1);

    return writer;
};

const createCatalogPage = (polaris: boolean): EvaWireDataWrapper =>
{
    const writer = new PacketWriter().int(7).string('NORMAL').string('default_3x3').int(1).string('header').int(1).string('text').int(2);

    writeCatalogOffer(writer, polaris, 10, 'chair');
    writeCatalogOffer(writer, polaris, 11, 'table');

    return writer.int(-1).byte(0).wrap();
};

const createRoomChat = (polaris: boolean): EvaWireDataWrapper =>
{
    const writer = new PacketWriter().int(3).string('ciao').int(0).int(1).int(0);

    if(polaris) writer.string('');

    writer.int(4);

    if(polaris) writer.string('').string('').string('').string('').string('').string('').string('icon-prefix-name');

    return writer.wrap();
};

describe('protocol dialect parsers', () =>
{
    afterEach(() => SetProtocolDialectOverride(null));

    describe.each([
        [ PROTOCOL_DIALECT_POLARIS, true ],
        [ PROTOCOL_DIALECT_ARCTURUS, false ],
    ])('%s dialect', (dialect: string, polaris: boolean) =>
    {
        it('parses the catalog index tree and leaves the suffix aligned', () =>
        {
            SetProtocolDialectOverride(dialect);

            const wrapper = createCatalogIndex(polaris);
            const parser = new CatalogIndexMessageParser();

            expect(parser.parse(wrapper)).toBe(true);
            expect(parser.root.children.length).toBe(1);
            expect(parser.root.children[0].pageId).toBe(7);
            expect(parser.root.children[0].pageName).toBe('furni');
            expect(parser.root.children[0].parentId).toBe(-1);
            expect(parser.catalogType).toBe('NORMAL');
            expect(wrapper.remainingBytes).toBe(0);
        });

        it('parses every room user without cursor drift', () =>
        {
            SetProtocolDialectOverride(dialect);

            const wrapper = createRoomUsers(polaris);
            const parser = new RoomUnitParser();

            expect(parser.parse(wrapper)).toBe(true);
            expect(parser.users.map(user => user.name)).toEqual([ 'first', 'second' ]);
            expect(parser.users.map(user => user.roomIndex)).toEqual([ 1, 2 ]);
            expect(parser.users[1].figure).toBe('hr-100');
            expect(parser.users[1].activityPoints).toBe(10);
            expect(parser.users[1].isModerator).toBe(true);
            expect(wrapper.remainingBytes).toBe(0);
        });

        it('parses a floor item and leaves nothing unread', () =>
        {
            SetProtocolDialectOverride(dialect);

            const wrapper = createFloorItem(polaris);
            const parser = new FurnitureFloorDataParser(wrapper);

            expect(parser.itemId).toBe(55);
            expect(parser.spriteId).toBe(13);
            expect(parser.userId).toBe(9);
            expect(parser.allowStack).toBe(polaris);
            expect(wrapper.remainingBytes).toBe(0);
        });
        it('parses a catalog page with every offer aligned', () =>
        {
            SetProtocolDialectOverride(dialect);

            const wrapper = createCatalogPage(polaris);
            const parser = new CatalogPageMessageParser();

            parser.flush();

            expect(parser.parse(wrapper)).toBe(true);
            expect(parser.pageId).toBe(7);
            expect(parser.layoutCode).toBe('default_3x3');
            expect(parser.offers.map(offer => offer.offerId)).toEqual([ 10, 11 ]);
            expect(parser.offers[1].previewImage).toBe('table.png');
            expect(parser.offers.map(offer => offer.haveOffer)).toEqual([ true, true ]);
            expect(parser.offers[1].products[0].furniClassId).toBe(111);
            expect(parser.offerId).toBe(-1);
            expect(parser.frontPageItems.length).toBe(0);
            expect(wrapper.remainingBytes).toBe(0);
        });

        it('parses a room chat message without cursor drift', () =>
        {
            SetProtocolDialectOverride(dialect);

            const wrapper = createRoomChat(polaris);
            const parser = new RoomUnitChatParser();

            parser.flush();

            expect(parser.parse(wrapper)).toBe(true);
            expect(parser.roomIndex).toBe(3);
            expect(parser.message).toBe('ciao');
            expect(parser.bubble).toBe(1);
            expect(parser.messageLength).toBe(4);
            expect(parser.displayOrder).toBe('icon-prefix-name');
            expect(wrapper.remainingBytes).toBe(0);
        });
    });
});
