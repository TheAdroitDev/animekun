"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";

import { updateProfileAction } from "../actions/update-profile";
import { PROFILE_BIO_MAX, PROFILE_NAME_MAX } from "../validations/profile-schema";

interface ProfileIdentityProps {
    name: string;
    email: string;
    bio: string | null;
    joined: string;
}

/**
 * Profile header text: name, email, bio, joined date, plus "Edit profile",
 * which swaps the text for a small form in place. After a save the page
 * re-renders from the database (router.refresh, no revalidatePath).
 */
export function ProfileIdentity({ name: initialName, email, bio: initialBio, joined }: ProfileIdentityProps) {
    const [editing, setEditing] = useState(false);
    // Shows the saved values at once; router.refresh() then brings the same
    // values from the database (and the avatar initials).
    const [{ name, bio }, setProfile] = useState({ name: initialName, bio: initialBio });
    const editButtonRef = useRef<HTMLButtonElement>(null);

    const close = () => {
        setEditing(false);
        requestAnimationFrame(() => editButtonRef.current?.focus());
    };

    if (editing) {
        return (
            <EditProfileForm
                name={name}
                bio={bio}
                onCancel={close}
                onSaved={(saved) => {
                    setProfile(saved);
                    close();
                }}
            />
        );
    }

    return (
        <div className="profile-identity">
            <h1 className="profile-name">{name}</h1>
            <p className="profile-email">{email}</p>
            {bio && <p className="profile-bio">{bio}</p>}
            <p className="profile-joined">Joined {joined}</p>
            <button
                ref={editButtonRef}
                type="button"
                className="profile-edit-btn"
                onClick={() => setEditing(true)}
            >
                <Pencil size={14} aria-hidden="true" />
                Edit profile
            </button>
        </div>
    );
}

function EditProfileForm({
    name: initialName,
    bio: initialBio,
    onCancel,
    onSaved,
}: {
    name: string;
    bio: string | null;
    onCancel: () => void;
    onSaved: (saved: { name: string; bio: string | null }) => void;
}) {
    const [name, setName] = useState(initialName);
    const [bio, setBio] = useState(initialBio ?? "");
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const nameId = useId();
    const bioId = useId();
    const bioCountId = useId();

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
            const result = await updateProfileAction({ name, bio });
            if (!result.ok) {
                setError(result.error);
                return;
            }
            onSaved({ name: result.name, bio: result.bio });
            router.refresh();
        });
    };

    return (
        <form
            className="profile-identity profile-form"
            onSubmit={handleSubmit}
            onKeyDown={(e) => {
                if (e.key === "Escape" && !isPending) onCancel();
            }}
            aria-label="Edit profile"
        >
            <label htmlFor={nameId} className="profile-form-label">
                Name
            </label>
            <input
                id={nameId}
                className="profile-form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={PROFILE_NAME_MAX}
                required
                autoComplete="name"
                autoFocus
                disabled={isPending}
            />

            <label htmlFor={bioId} className="profile-form-label">
                Bio <span className="profile-form-optional">(optional)</span>
            </label>
            <textarea
                id={bioId}
                className="profile-form-input profile-form-textarea"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={PROFILE_BIO_MAX}
                rows={3}
                placeholder="A line about you and your favorite anime"
                aria-describedby={bioCountId}
                disabled={isPending}
            />
            <span id={bioCountId} className="profile-form-count">
                {bio.length}/{PROFILE_BIO_MAX}
            </span>

            {error && (
                <p className="profile-form-error" role="alert">
                    {error}
                </p>
            )}

            <div className="profile-form-actions">
                <button type="submit" className="profile-form-save" disabled={isPending}>
                    {isPending ? "Saving…" : "Save"}
                </button>
                <button type="button" className="profile-form-cancel" onClick={onCancel} disabled={isPending}>
                    Cancel
                </button>
            </div>
        </form>
    );
}
