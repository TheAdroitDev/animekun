import {
    Bookmark,
    CheckCheck,
    Crown,
    Eye,
    Flame,
    Gamepad2,
    Library,
    Lock,
    Repeat,
    type LucideIcon,
} from "lucide-react";

import type { Achievement, AchievementId } from "../utils/achievements";

const ICONS: Record<AchievementId, LucideIcon> = {
    "first-bookmark": Bookmark,
    collector: Library,
    completionist: CheckCheck,
    "first-quiz": Gamepad2,
    regular: Repeat,
    "hot-streak": Flame,
    flawless: Crown,
    "sharp-eye": Eye,
};

/** Profile badges: unlocked in colour, locked greyed out with progress. */
export function AchievementGrid({ achievements }: { achievements: Achievement[] }) {
    const unlockedCount = achievements.filter((a) => a.unlocked).length;

    return (
        <section className="profile-section" aria-labelledby="profile-achievements-title">
            <div className="profile-section-head">
                <h2 id="profile-achievements-title" className="profile-section-title">
                    Achievements
                </h2>
                <span className="profile-section-meta">
                    {unlockedCount} / {achievements.length} unlocked
                </span>
            </div>

            <ul className="achievements">
                {achievements.map(({ id, title, description, unlocked, progress }) => {
                    const Icon = unlocked ? ICONS[id] : Lock;
                    return (
                        <li
                            key={id}
                            className={unlocked ? "achievement" : "achievement achievement-locked"}
                        >
                            <span className="achievement-icon" aria-hidden="true">
                                <Icon size={20} />
                            </span>
                            <span className="achievement-title">{title}</span>
                            <span className="achievement-desc">{description}</span>
                            <span className="achievement-status">{unlocked ? "Unlocked" : progress}</span>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
