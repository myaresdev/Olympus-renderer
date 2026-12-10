import { IAnimation, IAnimationLayerData, IAnimationManager, IAssetAnimation } from '@olympus/api';
import { AvatarStructure } from '../AvatarStructure';
import { Animation } from './Animation';

export class AnimationManager implements IAnimationManager
{
    private _animations: Map<string, Animation>;

    constructor()
    {
        this._animations = new Map();
    }

    public registerAnimation(structure: AvatarStructure, animations: { [index: string]: IAssetAnimation }): boolean
    {
        if(!animations) return false;

        // a library can hold several effects (one animation each, named fx.<id>): register all of them
        let registered = false;

        for(const animationData of Object.values(animations))
        {
            if(!animationData || !animationData.name) continue;

            this._animations.set(animationData.name, new Animation(structure, animationData));

            registered = true;
        }

        return registered;
    }

    public getAnimation(animation: string): Animation
    {
        const existing = this._animations.get(animation);

        if(!existing) return null;

        return existing;
    }

    public getLayerData(animation: string, frameCount: number, spriteId: string, actionName: string = null): IAnimationLayerData
    {
        const existing = this.getAnimation(animation);

        if(!existing) return null;

        if(actionName)
        {
            // an override (mv, std, sit...) only replaces the sprites it names; the others keep their default frames
            const overrideLayerData = existing.getLayerData(frameCount, spriteId, actionName);

            if(overrideLayerData) return overrideLayerData;
        }

        return existing.getLayerData(frameCount, spriteId);
    }

    public get animations(): Map<string, IAnimation>
    {
        return this._animations;
    }
}
