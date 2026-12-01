"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";

import { signOut } from "@/lib/auth-client";
import { resetAnalyticsIdentity } from "@/components/analytics/TracwellAnalytics";

import { deleteAccountAction } from "../actions/delete-account";

/**
 * Last section of /profile: "Delete my account". The button opens a
 * confirm toast (bottom centre); only its "Delete forever" deletes. Focus is
 * NOT moved to the toast (a tap must never pull focus); it sits right after
 * the button in the DOM, so Tab reaches it. Escape or Cancel closes it.
 */
export function DangerZone() {
    const [confirming, setConfirming] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const titleId = useId();
    const descId = useId();

    useEffect(() => {
        if (!confirming || isPending) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setConfirming(false);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [confirming, isPending]);

    const handleDelete = () => {
        setError(null);
        startTransition(async () => {
            const result = await deleteAccountAction();
            if (!result.ok) {
                setError(result.error);
                return;
            }
            // The session rows are gone; this clears the cookies and the
            // client session. A failure here only leaves stale cookies.
            await signOut().catch(() => {});
            resetAnalyticsIdentity();
            // Full load on purpose: drops every client cache (bookmark map, queries).
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/");
        });
    };

    return (
        <section className="profile-section danger-zone" aria-labelledby="danger-zone-title">
            <div className="profile-section-head">
                <h2 id="danger-zone-title" className="profile-section-title danger-zone-title">
                    Danger zone
                </h2>
            </div>

            <div className="danger-zone-body">
                <AlertTriangle size={20} className="danger-zone-icon" aria-hidden="true" />
                <div className="danger-zone-text">
                    <p className="danger-zone-heading">Delete my account</p>
                    <p className="danger-zone-desc">
                        Permanently deletes your profile, watchlist and quiz scores, and signs you out.
                        This cannot be undone.
                    </p>
                </div>
                <button
                    type="button"
                    className="danger-zone-btn"
                    onClick={() => {
                        setError(null);
                        setConfirming(true);
                    }}
                    disabled={confirming}
                >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete my account
                </button>
            </div>

            {confirming && (
                <div className="confirm-toast" role="alertdialog" aria-labelledby={titleId} aria-describedby={descId}>
                    <p id={titleId} className="confirm-toast-title">
                        Delete your account?
                    </p>
                    <p id={descId} className="confirm-toast-text">
                        Your profile, watchlist and quiz scores will be erased for good. You can&apos;t undo this.
                    </p>
                    {error && (
                        <p className="confirm-toast-error" role="alert">
                            {error}
                        </p>
                    )}
                    <div className="confirm-toast-actions">
                        <button
                            type="button"
                            className="confirm-toast-delete"
                            onClick={handleDelete}
                            disabled={isPending}
                        >
                            {isPending ? "Deleting…" : "Delete forever"}
                        </button>
                        <button
                            type="button"
                            className="confirm-toast-cancel"
                            onClick={() => setConfirming(false)}
                            disabled={isPending}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
