import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import "@/styles/parkour.css";
import { draw } from "./render";
import { createWorld, score, step, type World } from "./sim";

type Status = "MENU" | "PLAYING" | "PAUSED" | "OVER";

const BEST_KEY = "fox-parkour-best";
const STEP = 1 / 120;

const OOPS = [
    "oof.",
    "bonk!",
    "gravity: 1, fox: 0",
    "fox.exe has stopped responding",
    "the floor was a suggestion",
    "nap time?",
    "that was a window, not a floor",
    "skill issue (cutely)",
    "yeet",
];

const readBest = () => {
    try {
        return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
        return 0;
    }
};

const FoxParkour = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const worldRef = useRef<World | null>(null);
    const statusRef = useRef<Status>("MENU");
    const input = useRef({ edge: false, held: false });

    const [status, setStatus] = useState<Status>("MENU");
    const [result, setResult] = useState({ score: 0, stars: 0, hopped: 0, oops: OOPS[0] });
    const [best, setBest] = useState(readBest);
    const bestRef = useRef(best);

    const changeStatus = useCallback((next: Status) => {
        statusRef.current = next;
        setStatus(next);
    }, []);

    const start = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        worldRef.current = createWorld(canvas.clientWidth, canvas.clientHeight, Date.now() | 0);
        input.current = { edge: false, held: false };
        changeStatus("PLAYING");
    }, [changeStatus]);

    // size the canvas to the screen (crisp on hi-dpi) and keep the world in sync
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        (document.activeElement as HTMLElement | null)?.blur();

        const resize = () => {
            const dpr = window.devicePixelRatio || 1;
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (worldRef.current) {
                worldRef.current.W = w;
                worldRef.current.H = h;
            } else {
                worldRef.current = createWorld(w, h, 7);
            }
        };

        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        return () => observer.disconnect();
    }, []);

    // keyboard + auto-pause
    useEffect(() => {
        const JUMP = new Set([" ", "arrowup", "w"]);

        const onDown = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            const current = statusRef.current;

            if (key === "escape" || key === "p") {
                if (event.repeat) return;
                if (current === "PLAYING") changeStatus("PAUSED");
                else if (current === "PAUSED") changeStatus("PLAYING");
                return;
            }
            if (JUMP.has(key) && current === "PLAYING") {
                event.preventDefault();
                if (!event.repeat) input.current.edge = true;
                input.current.held = true;
            }
        };
        const onUp = (event: KeyboardEvent) => {
            if (JUMP.has(event.key.toLowerCase())) input.current.held = false;
        };
        const onAway = () => {
            input.current.held = false;
            if (statusRef.current === "PLAYING") changeStatus("PAUSED");
        };
        const onVisibility = () => {
            if (document.hidden) onAway();
        };

        window.addEventListener("keydown", onDown);
        window.addEventListener("keyup", onUp);
        window.addEventListener("blur", onAway);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            window.removeEventListener("keydown", onDown);
            window.removeEventListener("keyup", onUp);
            window.removeEventListener("blur", onAway);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [changeStatus]);

    // the loop: fixed timestep simulation, draw every frame
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        let frame = 0;
        let last = 0;
        let acc = 0;

        const loop = (now: number) => {
            const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
            last = now;
            const world = worldRef.current;

            if (world) {
                if (statusRef.current === "PLAYING") {
                    acc += dt;
                    while (acc >= STEP && world.alive) {
                        step(world, STEP, { jumpPressed: input.current.edge, jumpHeld: input.current.held });
                        input.current.edge = false;
                        acc -= STEP;
                    }
                    if (!world.alive) {
                        const final = score(world);
                        if (final > bestRef.current) {
                            bestRef.current = final;
                            try {
                                localStorage.setItem(BEST_KEY, String(final));
                            } catch {
                                // best score is a nicety
                            }
                        }
                        setBest(bestRef.current);
                        setResult({
                            score: final,
                            stars: world.starsTaken,
                            hopped: world.hopped,
                            oops: OOPS[Math.floor(Math.random() * OOPS.length)],
                        });
                        changeStatus("OVER");
                    }
                } else {
                    acc = 0;
                }
                draw(ctx, world, bestRef.current);
            }
            frame = requestAnimationFrame(loop);
        };

        frame = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(frame);
    }, [changeStatus]);

    const press = () => {
        if (statusRef.current !== "PLAYING") return;
        input.current.edge = true;
        input.current.held = true;
    };
    const release = () => {
        input.current.held = false;
    };

    return (
        <div className="pk" role="application" aria-label="Fox Parkour">
            <canvas
                ref={canvasRef}
                className="pk__canvas"
                onPointerDown={press}
                onPointerUp={release}
                onPointerCancel={release}
                onPointerLeave={release}
            />

            {status === "MENU" && (
                <div className="pk-backdrop">
                    <div className="pk-dialog" role="dialog" aria-label="Fox Parkour">
                        <div className="pk-dialog__bar">Fox Parkour</div>
                        <div className="pk-dialog__body">
                            <p>hop across the windows. don&apos;t fall in the void. (it&apos;s a desktop)</p>
                            <ul>
                                <li>Jump: Space / W / ↑, or tap / click</li>
                                <li>Hold for a big hop, tap for a little one</li>
                                <li>Press again in the air for a second jump</li>
                                <li>Esc pauses</li>
                            </ul>
                            <button type="button" className="pk-btn" onClick={start} autoFocus>
                                <Play size={14} aria-hidden="true" /> Start
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {status === "PAUSED" && (
                <div className="pk-backdrop">
                    <div className="pk-dialog" role="dialog" aria-label="Paused">
                        <div className="pk-dialog__bar">Paused</div>
                        <div className="pk-dialog__body">
                            <div className="pk-row">
                                <button type="button" className="pk-btn" onClick={() => changeStatus("PLAYING")} autoFocus>
                                    <Play size={14} aria-hidden="true" /> Resume
                                </button>
                                <button type="button" className="pk-btn" onClick={start}>
                                    <RotateCcw size={14} aria-hidden="true" /> Restart
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {status === "OVER" && (
                <div className="pk-backdrop">
                    <div className="pk-dialog" role="dialog" aria-label="Game over">
                        <div className="pk-dialog__bar">{result.oops}</div>
                        <div className="pk-dialog__body">
                            <p className="pk-big">{result.score}</p>
                            <p>
                                {result.hopped} windows &middot; {result.stars} stars &middot;{" "}
                                {result.score >= best && result.score > 0 ? "new best!" : `best ${best}`}
                            </p>
                            <button type="button" className="pk-btn" onClick={start} autoFocus>
                                <RotateCcw size={14} aria-hidden="true" /> Again
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FoxParkour;
