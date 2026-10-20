import { GetConfiguration } from '@olympus/configuration';

export const PROTOCOL_DIALECT_POLARIS = 'polaris';
export const PROTOCOL_DIALECT_ARCTURUS = 'arcturus';

let override: string = null;

export const GetProtocolDialect = (): string =>
{
    if(override) return override;

    return GetConfiguration().getValue<string>('protocol.dialect', PROTOCOL_DIALECT_POLARIS);
};

export const IsArcturusDialect = (): boolean => (GetProtocolDialect() === PROTOCOL_DIALECT_ARCTURUS);

export const SetProtocolDialectOverride = (dialect: string): void =>
{
    override = dialect;
};
