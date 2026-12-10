import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { EvaWireDataWrapper } from '../../../codec/evawire/EvaWireDataWrapper';
import { PluginUiFileParser } from './PluginUiFileParser';
import { PluginUiMessageParser } from './PluginUiMessageParser';
import { PluginUiModulesParser } from './PluginUiModulesParser';

const wrap = (writer: BinaryWriter) => new EvaWireDataWrapper(0, new BinaryReader(writer.getBuffer()));

describe('plugin interface packets', () =>
{
    it('joins the pieces of a file in the order the plugin writes them', () =>
    {
        const writer = new BinaryWriter();

        writer.writeString('realistic-cars');
        writer.writeString('ui/img/wheel.png');
        writer.writeString('image/png');
        writer.writeInt(3);
        writer.writeString('iVBO');
        writer.writeString('Rw0K');
        writer.writeString('Gg==');

        const parser = new PluginUiFileParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.moduleId).toBe('realistic-cars');
        expect(parser.name).toBe('ui/img/wheel.png');
        expect(parser.contentType).toBe('image/png');
        expect(parser.base64).toBe('iVBORw0KGg==');
    });

    it('reads an empty file as an empty string', () =>
    {
        const writer = new BinaryWriter();

        writer.writeString('a');
        writer.writeString('ui/a.js');
        writer.writeString('text/javascript');
        writer.writeInt(0);

        const parser = new PluginUiFileParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.base64).toBe('');
    });

    it('reads the module list in the order the plugin writes it', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(2);
        writer.writeString('realistic-cars');
        writer.writeInt(1);
        writer.writeString('ui/dashboard.js');
        writer.writeInt(4);
        writer.writeString('other');
        writer.writeInt(2);
        writer.writeString('ui/other.mjs');
        writer.writeInt(1);

        const parser = new PluginUiModulesParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.modules).toEqual([
            { id: 'realistic-cars', api: 1, entry: 'ui/dashboard.js', fileCount: 4 },
            { id: 'other', api: 2, entry: 'ui/other.mjs', fileCount: 1 }
        ]);
    });

    it('has no modules when no plugin declares an interface', () =>
    {
        const writer = new BinaryWriter();

        writer.writeInt(0);

        const parser = new PluginUiModulesParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.modules).toEqual([]);
    });

    it('reads a message as the module id and its text', () =>
    {
        const writer = new BinaryWriter();

        writer.writeString('realistic-cars');
        writer.writeString('{"t":"state","on":true}');

        const parser = new PluginUiMessageParser();

        parser.flush();
        parser.parse(wrap(writer));

        expect(parser.moduleId).toBe('realistic-cars');
        expect(parser.text).toBe('{"t":"state","on":true}');
    });
});
