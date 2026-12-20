import mongoose, { ClientSession } from "mongoose";

/**
 * Executes a callback inside a MongoDB multi-document transaction.
 * Uses the driver's `withTransaction` helper so transient errors (e.g., WriteConflict)
 * and unknown commit results are automatically retried.
 */
export const withTransaction = async <T>(
    fn: (session: ClientSession) => Promise<T>
): Promise<T> => {
    const session = await mongoose.startSession();
    try {
        return await session.withTransaction(async () => {
            return await fn(session);
        });
    } finally {
        await session.endSession();
    }
};