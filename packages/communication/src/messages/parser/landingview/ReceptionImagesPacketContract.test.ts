import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { ReceptionImageResultEvent, ReceptionImagesEvent } from '../../incoming/landingview';
import { RECEPTION_IMAGE_CHUNK_BYTES, ReceptionImagesRequestComposer, ReceptionImageUploadComposer } from '../../outgoing/landingview';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { ReceptionImageResultParser } from './ReceptionImageResultParser';
import { ReceptionImagesParser } from './ReceptionImagesParser';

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
    readString()
    {
        const length = this.reader.readShort();

        return this.reader.readBytes(length).toString('utf8');
    }
    get bytesAvailable()
    {
        return this.reader.remaining() > 0;
    }
}

const wrap = (writer: BinaryWriter) => new TestWrapper(new BinaryReader(writer.getBuffer())) as any;

describe('hotel view artwork packet contract', () =>
{
    it('uses the plugin headers and registers the requests and the responses', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.RECEPTION_IMAGES_REQUEST).toBe(9418);
        expect(OutgoingHeader.RECEPTION_IMAGE_UPLOAD).toBe(9419);
        expect(IncomingHeader.RECEPTION_IMAGES).toBe(9418);
        expect(IncomingHeader.RECEPTION_IMAGE_RESULT).toBe(9419);

        expect(messages.composers.get(9418)).toBe(ReceptionImagesRequestComposer);
        expect(messages.composers.get(9419)).toBe(ReceptionImageUploadComposer);
        expect(messages.events.get(9418)).toBe(ReceptionImagesEvent);
        expect(messages.events.get(9419)).toBe(ReceptionImageResultEvent);
    });

    it('sends a chunk as name, total, offset, then int length + the raw bytes of the view only', () =>
    {
        expect(new ReceptionImagesRequestComposer().getMessageArray()).toEqual([]);

        const backing = new Uint8Array([ 1, 0x89, 0x50, 0x4e, 0x47, 6 ]);
        const data = new ReceptionImageUploadComposer('night.png', 900000, 400000, backing.subarray(1, 5)).getMessageArray();

        expect(data.slice(0, 4)).toEqual([ 'night.png', 900000, 400000, 4 ]);
        expect(data[4]).toBeInstanceOf(ArrayBuffer);
        expect(Array.from(new Uint8Array(data[4] as ArrayBuffer))).toEqual([ 0x89, 0x50, 0x4e, 0x47 ]);
    });

    it('keeps a full chunk below the emulator packet limit', () =>
    {
        // GameByteFrameDecoder: 417792 bytes, header id, name and the three ints included.
        expect(RECEPTION_IMAGE_CHUNK_BYTES + 2 + 2 + 53 + 12).toBeLessThanOrEqual(417792);
    });

    it('parses the folder listing', () =>
    {
        const writer = new BinaryWriter();
        writer.writeByte(1); writer.writeByte(1); writer.writeInt(4194304);
        writer.writeInt(2); writer.writeString('drape.png'); writer.writeString('Terrazza d’ingresso.png');

        const parser = new ReceptionImagesParser();
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.data).toEqual({ available: true, uploadEnabled: true, maxBytes: 4194304, names: [ 'drape.png', 'Terrazza d’ingresso.png' ] });

        expect(parser.flush()).toBe(true);
        expect(parser.data).toEqual({ available: false, uploadEnabled: false, maxBytes: 0, names: [] });
    });

    it('parses an acknowledged chunk and a refused upload', () =>
    {
        const ok = new BinaryWriter();
        ok.writeByte(1); ok.writeString(''); ok.writeString(''); ok.writeString('night.png'); ok.writeInt(400000); ok.writeByte(0);

        const parser = new ReceptionImageResultParser();
        expect(parser.parse(wrap(ok))).toBe(true);
        expect([ parser.success, parser.name, parser.received, parser.complete ]).toEqual([ true, 'night.png', 400000, false ]);

        const ko = new BinaryWriter();
        ko.writeByte(0); ko.writeString('name_taken'); ko.writeString('An image with this name is already in the folder.'); ko.writeString('night.png'); ko.writeInt(0); ko.writeByte(0);

        expect(parser.flush()).toBe(true);
        expect(parser.parse(wrap(ko))).toBe(true);
        expect([ parser.success, parser.errorCode, parser.errorMessage, parser.name ]).toEqual([ false, 'name_taken', 'An image with this name is already in the folder.', 'night.png' ]);
    });
});
