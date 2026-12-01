"use server";

import { getServerSession } from "@/lib/auth/session";

import { updateProfile } from "../services/profile-service";
import { updateProfileSchema } from "../validations/profile-schema";

export type UpdateProfileResult =
    | { ok: true; name: string; bio: string | null }
    | { ok: false; error: string };

/**
 * Edit profile (name + bio). Checklist: validate → session → user id from
 * the session → one UPDATE. No revalidatePath: the form calls
 * router.refresh() after a save.
 */
export async function updateProfileAction(input: unknown): Promise<UpdateProfileResult> {
    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid profile" };
    }

    const session = await getServerSession();
    if (!session) return { ok: false, error: "Your session expired. Sign in again." };

    try {
        const saved = await updateProfile(session.user.id, parsed.data.name, parsed.data.bio);
        if (!saved) return { ok: false, error: "Your session expired. Sign in again." };
        // The saved (trimmed) values, so the form can show them right away.
        return { ok: true, name: parsed.data.name, bio: parsed.data.bio };
    } catch (error) {
        console.error("updateProfileAction failed:", error);
        return { ok: false, error: "Couldn't save. Try again." };
    }
}
