export interface IBlockedUsersManager
{
    init(): void;
    requestBlockedUsers(): void;
    blockUser(userId: number): void;
    unblockUser(userId: number): void;
    isBlocked(userId: number): boolean;

    /**
     * The current block list as a frozen, referentially stable array. The same reference is
     * returned until the list changes; changes dispatch `NitroEventType.BLOCKED_USERS_UPDATED`.
     */
    getBlockedUsersSnapshot(): ReadonlyArray<number>;
}
