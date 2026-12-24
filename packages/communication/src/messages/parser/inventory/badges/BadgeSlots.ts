import { IMessageDataWrapper } from '@olympus/api';

const MAX_BADGE_SLOT = 64;

/**
 * Reads a counted list of (slot, code) pairs into an array indexed by slot: the badge worn in slot 1 sits at index 0
 * and a free slot is ''. The server lists the worn badges in no fixed order and leaves the free slots out, so the
 * order of arrival says nothing about where a badge is worn.
 */
export const readBadgeSlots = (wrapper: IMessageDataWrapper): string[] =>
{
    const slots: string[] = [];
    const unplaced: string[] = [];

    let count = wrapper.readInt();

    while(count > 0)
    {
        const slot = wrapper.readInt();
        const code = wrapper.readString();

        if(slot >= 1 && slot <= MAX_BADGE_SLOT && slots[slot - 1] === undefined) slots[slot - 1] = code;
        else unplaced.push(code);

        count--;
    }

    const badges = Array.from(slots, code => code ?? '');

    // A badge without a usable slot keeps the old behaviour: the first free place, in order of arrival.
    for(const code of unplaced)
    {
        const free = badges.indexOf('');

        if(free === -1) badges.push(code);
        else badges[free] = code;
    }

    return badges;
};
