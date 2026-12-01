"use server";

import { getFreshServerSession } from "@/lib/auth/session";

import { deleteUser } from "../services/profile-service";

export type DeleteAccountResult = { ok: true } | { ok: false; error: string };

/**
 * Permanently delete the signed-in user's account. Checklist: fresh session
 * (no cookie cache) → user id from the session → one DELETE (cascades).
 * Takes no input: it can only ever delete the caller. The client then signs
 * out to clear the session cookies.
 */
export async function deleteAccountAction(): Promise<DeleteAccountResult> {
    const session = await getFreshServerSession();
    if (!session) return { ok: false, error: "Your session expired. Sign in again." };

    try {
        await deleteUser(session.user.id);
        return { ok: true };
    } catch (error) {
        console.error("deleteAccountAction failed:", error);
        return { ok: false, error: "Couldn't delete your account. Try again." };
    }
}
