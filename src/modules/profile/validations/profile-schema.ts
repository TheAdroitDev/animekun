import { z } from "zod";

export const PROFILE_NAME_MAX = 50;
export const PROFILE_BIO_MAX = 160;

// Control characters (tabs, NUL, …) are never valid; the bio may keep line breaks.
const CONTROL_CHARS = /[\u0000-\u0009\u000B-\u001F\u007F]/;

// Edit profile form. Plain text only: React escapes it when rendered.
export const updateProfileSchema = z.object({
    name: z
        .string()
        .transform((s) => s.trim().replace(/\s+/g, " "))
        .pipe(
            z
                .string()
                .min(1, "Name can't be empty")
                .max(PROFILE_NAME_MAX, `Name can be at most ${PROFILE_NAME_MAX} characters`)
                .refine((s) => !CONTROL_CHARS.test(s), "Name has invalid characters"),
        ),
    bio: z
        .string()
        .transform((s) => s.replace(/\r\n?/g, "\n").trim())
        .pipe(
            z
                .string()
                .max(PROFILE_BIO_MAX, `Bio can be at most ${PROFILE_BIO_MAX} characters`)
                .refine((s) => !CONTROL_CHARS.test(s), "Bio has invalid characters"),
        )
        // An empty bio is stored as NULL.
        .transform((s) => (s === "" ? null : s)),
});

export type UpdateProfileInput = z.input<typeof updateProfileSchema>;
