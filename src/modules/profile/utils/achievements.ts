import type { BookmarkStatus } from "@/modules/bookmarks/types";
import { QUESTIONS_PER_GAME } from "@/modules/quiz/constants";
import type { UserQuizStats } from "@/modules/quiz/types";

/**
 * Profile badges, worked out from the stats the page already loads: no
 * writes, no extra queries. A badge can lock again if its number drops
 * (e.g. bookmarks removed). The `achievements` table stays unused until
 * badges need to be stored (unlock dates, "new badge" toasts).
 */

export type AchievementId =
    | "first-bookmark"
    | "collector"
    | "completionist"
    | "first-quiz"
    | "regular"
    | "hot-streak"
    | "flawless"
    | "sharp-eye";

export interface Achievement {
    id: AchievementId;
    title: string;
    description: string;
    unlocked: boolean;
    /** Shown on locked badges, e.g. "3 / 10 games". */
    progress: string;
}

const SHARP_EYE_GAMES = 5;
const SHARP_EYE_ACCURACY = 0.8;

const progress = (value: number, goal: number, unit: string) => `${Math.min(value, goal)} / ${goal} ${unit}`;

function countBadge(
    id: AchievementId,
    title: string,
    description: string,
    value: number,
    goal: number,
    unit: string,
): Achievement {
    return { id, title, description, unlocked: value >= goal, progress: progress(value, goal, unit) };
}

export function getAchievements(
    bookmarkCounts: Record<BookmarkStatus, number>,
    quiz: UserQuizStats,
): Achievement[] {
    const bookmarkTotal = Object.values(bookmarkCounts).reduce((sum, n) => sum + n, 0);
    const accuracyPct = Math.round(quiz.accuracy * 100);

    return [
        countBadge("first-bookmark", "First Bookmark", "Add an anime to your watchlist", bookmarkTotal, 1, "bookmarks"),
        countBadge("collector", "Collector", "Bookmark 25 anime", bookmarkTotal, 25, "bookmarks"),
        countBadge("completionist", "Completionist", "Mark 10 anime as Completed", bookmarkCounts.completed, 10, "completed"),
        countBadge("first-quiz", "First Quiz", "Finish a quiz game", quiz.games, 1, "games"),
        countBadge("regular", "Regular", "Finish 10 quiz games", quiz.games, 10, "games"),
        countBadge("hot-streak", "Hot Streak", "Answer 5 in a row correctly", quiz.bestStreak, 5, "in a row"),
        countBadge(
            "flawless",
            "Flawless",
            `Get ${QUESTIONS_PER_GAME}/${QUESTIONS_PER_GAME} in one game`,
            quiz.bestCorrect,
            QUESTIONS_PER_GAME,
            "correct",
        ),
        {
            id: "sharp-eye",
            title: "Sharp Eye",
            description: `${SHARP_EYE_ACCURACY * 100}%+ accuracy over ${SHARP_EYE_GAMES}+ games`,
            unlocked: quiz.games >= SHARP_EYE_GAMES && quiz.accuracy >= SHARP_EYE_ACCURACY,
            progress:
                quiz.games < SHARP_EYE_GAMES
                    ? progress(quiz.games, SHARP_EYE_GAMES, "games")
                    : `${accuracyPct}% / ${SHARP_EYE_ACCURACY * 100}%`,
        },
    ];
}
