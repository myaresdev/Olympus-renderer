import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { EvaWireDataWrapper } from '../../../codec/evawire/EvaWireDataWrapper';
import { AvailableCommandsParser } from './AvailableCommandsParser';

describe('AvailableCommandsParser', () =>
{
    const parse = (writer: BinaryWriter) =>
    {
        const parser = new AvailableCommandsParser();

        parser.flush();
        parser.parse(new EvaWireDataWrapper(0, new BinaryReader(writer.getBuffer())));

        return parser.commands;
    };

    const pairs = () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(2);
        writer.writeString('reload_catalogue');
        writer.writeString('');
        writer.writeString('sit');
        writer.writeString('Sit down.');

        return writer;
    };

    it('reads the aliases that trail the key/description pairs', () =>
    {
        const writer = pairs();

        writer.writeInt(2);
        writer.writeString('update_catalog');
        writer.writeString('update_shop');
        writer.writeInt(0);

        expect(parse(writer)).toEqual([
            { key: 'reload_catalogue', description: '', aliases: [ 'update_catalog', 'update_shop' ] },
            { key: 'sit', description: 'Sit down.', aliases: [] }
        ]);
    });

    it('reads a packet from a plugin that sends no aliases', () =>
    {
        expect(parse(pairs())).toEqual([
            { key: 'reload_catalogue', description: '', aliases: [] },
            { key: 'sit', description: 'Sit down.', aliases: [] }
        ]);
    });
});
