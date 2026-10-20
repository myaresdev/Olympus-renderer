import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CatalogStudioSessionMessageParser } from '../../../parser/catalog/studio/CatalogStudioSessionMessageParser';

export class CatalogStudioSessionEvent extends MessageEvent implements IMessageEvent
{
    constructor(callback: Function) { super(callback, CatalogStudioSessionMessageParser); }
    public getParser(): CatalogStudioSessionMessageParser { return this.parser as CatalogStudioSessionMessageParser; }
}
