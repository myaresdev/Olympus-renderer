import { describe, expect, it } from 'vitest';
import { AvatarFigureContainer } from './AvatarFigureContainer';

describe('AvatarFigureContainer layers', () =>
{
    it('keeps repeated set types as ordered layers and round-trips the figure string', () =>
    {
        const figure = 'hr-115-42.hd-195-19.ch-3030-82.ch-665-92.ca-1804-64.ca-1813-1';
        const container = new AvatarFigureContainer(figure);

        expect(container.getFigureString()).toBe(figure);
        expect(container.getPartLayers('ch').map(layer => layer.setId)).toEqual([ 3030, 665 ]);
        expect(container.getLayers().map(layer => layer.type)).toEqual([ 'hr', 'hd', 'ch', 'ch', 'ca', 'ca' ]);
    });

    it('exposes the base layer through the legacy single-part API', () =>
    {
        const container = new AvatarFigureContainer('ch-3030-82.ch-665-92');

        expect(Array.from(container.getPartTypeIds())).toEqual([ 'ch' ]);
        expect(container.hasPartType('ch')).toBe(true);
        expect(container.getPartSetId('ch')).toBe(3030);
        expect(container.getPartColorIds('ch')).toEqual([ 82 ]);
        expect(container.getPartSetId('lg')).toBe(0);
        expect(container.getPartColorIds('lg')).toEqual([]);
    });

    it('updatePart replaces only the base layer and removePart drops every layer', () =>
    {
        const container = new AvatarFigureContainer('ch-3030-82.ch-665-92.lg-275-1408');

        container.updatePart('ch', 210, [ 66 ]);
        expect(container.getFigureString()).toBe('ch-210-66.ch-665-92.lg-275-1408');

        container.updatePart('ha', 1002, [ 70 ]);
        expect(container.getFigureString()).toBe('ch-210-66.ch-665-92.lg-275-1408.ha-1002-70');

        container.removePart('ch');
        expect(container.hasPartType('ch')).toBe(false);
        expect(container.getFigureString()).toBe('lg-275-1408.ha-1002-70');
    });

    it('addPartLayer appends after the existing layers of the same type', () =>
    {
        const container = new AvatarFigureContainer('ch-3030-82');

        container.addPartLayer('ch', 665, [ 92 ]);
        container.addPartLayer('ch', 210, [ 66, 1 ]);

        expect(container.getPartLayers('ch').map(layer => layer.setId)).toEqual([ 3030, 665, 210 ]);
        expect(container.getFigureString()).toBe('ch-3030-82.ch-665-92.ch-210-66-1');
    });
});
