import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CatalogStudioValidationMessageParser } from '../../../parser/catalog/studio/CatalogStudioValidationMessageParser';

export class CatalogStudioValidationEvent extends MessageEvent implements IMessageEvent
{
    constructor(callback: Function) { super(callback, CatalogStudioValidationMessageParser); }
    public getParser(): CatalogStudioValidationMessageParser { return this.parser as CatalogStudioValidationMessageParser; }
}
