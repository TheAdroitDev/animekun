import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Flame, Gamepad2, Target, Trophy } from "lucide-react";

import { requireSession } from "@/lib/auth/session";
import { ROUTES } from "@/lib/constants/route";
import { UserAvatar } from "@/modules/auth/components/UserMenu";
import { BOOKMARK_STATUSES, BOOKMARK_STATUS_LABELS } from "@/modules/bookmarks/types";
import { getBookmarkCounts } from "@/modules/bookmarks/services/bookmark-service";
import { AchievementGrid } from "@/modules/profile/components/AchievementGrid";
import { DangerZone } from "@/modules/profile/components/DangerZone";
import { ProfileIdentity } from "@/modules/profile/components/ProfileIdentity";
import { getProfileUser } from "@/modules/profile/services/profile-service";
import { getAchievements } from "@/modules/profile/utils/achievements";
import { getLeaderboard, getUserQuizStats } from "@/modules/quiz/services/leaderboard";

// Private page: dynamic (reads the session), never indexed.
export const metadata: Metadata = {
    title: "My Profile | AnimeKun",
    robots: { index: false, follow: false },
};

const formatJoined = (value: Date | string) =>
    new Date(value).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const formatNumber = (n: number) => n.toLocaleString("en-US");

// 1-based place on a cached top-50 board, or null when not on it.
const rankOn = (board: { userId: string }[], userId: string) => {
    const index = board.findIndex((row) => row.userId === userId);
    return index === -1 ? null : index + 1;
};

export default async function ProfilePage() {
    // The real check (the proxy only looks for a cookie). User id from the session.
    const session = await requireSession(ROUTES.DASHBOARD.PROFILE);
    const { id } = session.user;

    // Name/bio/avatar from the database, not the session (its cookie caches
    // the user for 5 minutes, so it can hold a name from before an edit).
    // Ranks come from the leaderboard cache (5 min, top 50): no new query.
    const [user, bookmarkCounts, quiz, weekBoard, allBoard] = await Promise.all([
        getProfileUser(id),
        getBookmarkCounts(id),
        getUserQuizStats(id),
        getLeaderboard("week").catch(() => []),
        getLeaderboard("all").catch(() => []),
    ]);
    if (!user) redirect(ROUTES.AUTH.LOGIN); // account deleted mid-session
    const weekRank = rankOn(weekBoard, id);
    const allRank = rankOn(allBoard, id);
    const bookmarkTotal = BOOKMARK_STATUSES.reduce((sum, s) => sum + bookmarkCounts[s], 0);

    const quizStats = [
        { label: "Games played", value: formatNumber(quiz.games), icon: Gamepad2 },
        {
            label: "Total points",
            value: formatNumber(quiz.total),
            hint: `${formatNumber(quiz.weekTotal)} this week`,
            icon: Trophy,
        },
        { label: "Accuracy", value: `${Math.round(quiz.accuracy * 100)}%`, icon: Target },
        { label: "Best streak", value: formatNumber(quiz.bestStreak), icon: Flame },
    ];

    return (
        <div className="profile-page">
            <header className="profile-header">
                <UserAvatar
                    name={user.name}
                    email={user.email}
                    image={user.image}
                    size={88}
                    className="profile-avatar"
                />
                <ProfileIdentity
                    name={user.name}
                    email={user.email}
                    bio={user.bio}
                    joined={formatJoined(user.createdAt)}
                />
            </header>

            <section className="profile-section" aria-labelledby="profile-watchlist-title">
                <div className="profile-section-head">
                    <h2 id="profile-watchlist-title" className="profile-section-title">
                        Watchlist
                    </h2>
                    {bookmarkTotal > 0 && (
                        <Link href={ROUTES.DASHBOARD.BOOKMARKS} prefetch={false} className="profile-section-link">
                            Open watchlist
                        </Link>
                    )}
                </div>

                {bookmarkTotal === 0 ? (
                    <div className="profile-empty">
                        <p className="profile-empty-text">No anime bookmarked yet.</p>
                        <Link href={ROUTES.SEARCH} className="profile-empty-link">
                            Browse anime
                        </Link>
                    </div>
                ) : (
                    <div className="profile-watchlist">
                        <p className="profile-watchlist-total">
                            <span className="profile-watchlist-num">{formatNumber(bookmarkTotal)}</span> anime
                            bookmarked
                        </p>
                        <ul className="profile-chips">
                            {BOOKMARK_STATUSES.map((status) => (
                                <li key={status} className="profile-chip">
                                    <span className="profile-chip-num">{formatNumber(bookmarkCounts[status])}</span>
                                    {BOOKMARK_STATUS_LABELS[status]}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            <section className="profile-section" aria-labelledby="profile-quiz-title">
                <div className="profile-section-head">
                    <h2 id="profile-quiz-title" className="profile-section-title">
                        Quiz
                    </h2>
                    {quiz.games > 0 && (
                        <Link
                            href={ROUTES.DASHBOARD.QUIZ_LEADERBOARD}
                            prefetch={false}
                            className="profile-section-link"
                        >
                            Leaderboard
                        </Link>
                    )}
                </div>

                {quiz.games === 0 ? (
                    <div className="profile-empty">
                        <p className="profile-empty-text">No quiz games finished yet.</p>
                        <Link href={ROUTES.DASHBOARD.QUIZ} prefetch={false} className="profile-empty-link">
                            Play a quiz
                        </Link>
                    </div>
                ) : (
                    <ul className="profile-stats">
                        {quizStats.map(({ label, value, hint, icon: Icon }) => (
                            <li key={label} className="profile-stat">
                                <span className="profile-stat-icon" aria-hidden="true">
                                    <Icon size={18} />
                                </span>
                                <span className="profile-stat-value">{value}</span>
                                <span className="profile-stat-label">{label}</span>
                                {hint && <span className="profile-stat-hint">{hint}</span>}
                            </li>
                        ))}
                    </ul>
                )}

                {(weekRank || allRank) && (
                    <p className="profile-rank">
                        <Trophy size={15} aria-hidden="true" className="profile-rank-icon" />
                        <span>
                            {weekRank ? <strong>#{weekRank}</strong> : "Not in the top 50"} this week
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                            {allRank ? <strong>#{allRank}</strong> : "Not in the top 50"} all-time
                        </span>
                    </p>
                )}
            </section>

            <AchievementGrid achievements={getAchievements(bookmarkCounts, quiz)} />

            {/* Always last. */}
            <DangerZone />
        </div>
    );
}
