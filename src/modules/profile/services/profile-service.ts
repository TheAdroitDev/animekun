import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";

/**
 * Profile queries (server only). The user id always comes from the caller's
 * server-side session. Read from `users`, not the session: the session
 * cookie caches the user for 5 minutes, so it can hold an old name.
 */

export interface ProfileUser {
    name: string;
    email: string;
    image: string | null;
    bio: string | null;
    createdAt: Date;
}

/** One SELECT on the primary key. */
export async function getProfileUser(userId: string): Promise<ProfileUser | null> {
    const [row] = await db
        .select({
            name: users.name,
            email: users.email,
            image: users.avatarUrl,
            bio: users.bio,
            createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
    return row ?? null;
}

/**
 * Delete the account: one DELETE. Every table that points at users
 * (sessions, accounts, bookmarks, quiz games, preferences, achievements,
 * chat) cascades. ai_usage keys ("user:<uuid>") have no foreign key and stay
 * until they age out; they hold only daily counts.
 */
export async function deleteUser(userId: string): Promise<boolean> {
    const rows = await db.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
    return rows.length > 0;
}

/** One UPDATE. Returns false when the user no longer exists. */
export async function updateProfile(userId: string, name: string, bio: string | null): Promise<boolean> {
    const rows = await db
        .update(users)
        .set({ name, bio, updatedAt: sql`now()` })
        .where(eq(users.id, userId))
        .returning({ id: users.id });
    return rows.length > 0;
}
