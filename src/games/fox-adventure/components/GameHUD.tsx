import { Heart, Shield, Star, Timer, Trophy, Zap } from "lucide-react";
import useGameStore from "../state/gameStore";

const formatTime = (ms: number) => {
    const total = Math.floor(ms / 1000);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export const GameHUD = () => {
    const player = useGameStore((state) => state.player);
    const score = useGameStore((state) => state.score);
    const level = useGameStore((state) => state.level);
    const time = useGameStore((state) => state.time);
    const best = useGameStore((state) => Math.max(state.highScore, state.score));

    return (
        <div className="fox-hud">
            <div className="fox-hud__col">
                <div className="fox-panel fox-health">
                    <Heart size={16} aria-hidden="true" />
                    <span className="fox-health__bar">
                        <span style={{ width: `${player.health}%` }} />
                    </span>
                    <span>{player.health}</span>
                </div>
                <div className="fox-hud__chips">
                    {player.powerUps.map((u) => (
                        <div key={u.type} className="fox-panel fox-chip">
                            {u.type === "SHIELD" ? <Shield size={14} /> : <Zap size={14} />}
                            <span>{u.type.toLowerCase()}</span>
                            <b>{Math.max(0, Math.ceil((u.expiresAt - time) / 1000))}s</b>
                        </div>
                    ))}
                </div>
            </div>

            <div className="fox-panel fox-score">
                <b>Level {level}</b>
                <span>
                    <Star size={14} aria-hidden="true" /> {score.toLocaleString()}
                </span>
            </div>

            <div className="fox-hud__col fox-hud__col--right">
                <div className="fox-panel fox-stat">
                    <Timer size={14} aria-hidden="true" /> {formatTime(time)}
                </div>
                <div className="fox-panel fox-stat">
                    <Trophy size={14} aria-hidden="true" /> best {best.toLocaleString()}
                </div>
            </div>
        </div>
    );
};
