import { Play, RotateCcw } from "lucide-react";
import useGameStore from "../state/gameStore";

const Dialog = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="fox-backdrop">
        <div className="fox-dialog" role="dialog" aria-label={title}>
            <div className="fox-dialog__bar">{title}</div>
            <div className="fox-dialog__body">{children}</div>
        </div>
    </div>
);

export const GameOverlay = () => {
    const status = useGameStore((state) => state.status);
    const score = useGameStore((state) => state.score);
    const best = useGameStore((state) => state.highScore);
    const start = useGameStore((state) => state.start);
    const resume = useGameStore((state) => state.resume);

    if (status === "PLAYING") return null;

    if (status === "MENU") {
        return (
            <Dialog title="Fox Adventure">
                <p>Collect stars and gems. Don&apos;t get caught.</p>
                <ul>
                    <li>Move: WASD / arrow keys, or hold the mouse / your finger</li>
                    <li>Pause: Esc (it also pauses when you leave the tab)</li>
                    <li>Gems heal a little. Shields and speed boosts last 5 seconds.</li>
                </ul>
                <button type="button" className="fox-btn" onClick={start} autoFocus>
                    <Play size={14} aria-hidden="true" /> Start
                </button>
            </Dialog>
        );
    }

    if (status === "PAUSED") {
        return (
            <Dialog title="Paused">
                <div className="fox-dialog__row">
                    <button type="button" className="fox-btn" onClick={resume} autoFocus>
                        <Play size={14} aria-hidden="true" /> Resume
                    </button>
                    <button type="button" className="fox-btn" onClick={start}>
                        <RotateCcw size={14} aria-hidden="true" /> Restart
                    </button>
                </div>
            </Dialog>
        );
    }

    return (
        <Dialog title="Game over">
            <p className="fox-dialog__big">{score.toLocaleString()}</p>
            <p>{score >= best && score > 0 ? "New best!" : `Best: ${best.toLocaleString()}`}</p>
            <button type="button" className="fox-btn" onClick={start} autoFocus>
                <RotateCcw size={14} aria-hidden="true" /> Play again
            </button>
        </Dialog>
    );
};
