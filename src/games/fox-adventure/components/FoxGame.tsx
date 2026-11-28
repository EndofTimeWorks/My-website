import { useEffect, useRef } from "react";
import { Bird, Crosshair, Gem, Shield, Skull, Star, Zap } from "lucide-react";
import type { EnemyType } from "@/types/game";
import "@/styles/fox.css";
import useGameStore from "../state/gameStore";
import { useGameControls } from "../hooks/useGameControls";
import { useGameLoop } from "../hooks/useGameLoop";
import { GameHUD } from "./GameHUD";
import { GameOverlay } from "./GameOverlay";
import { Player } from "./Player";

const at = (x: number, y: number) => ({ transform: `translate3d(${x}px, ${y}px, 0)` });

const ENEMY_ICON: Record<EnemyType, typeof Skull> = {
    WOLF: Skull,
    OWL: Bird,
    HUNTER: Crosshair,
};

const FoxGame = () => {
    const status = useGameStore((state) => state.status);
    const collectibles = useGameStore((state) => state.collectibles);
    const enemies = useGameStore((state) => state.enemies);
    const powerUps = useGameStore((state) => state.powerUps);
    const popups = useGameStore((state) => state.popups);
    const time = useGameStore((state) => state.time);
    const worldRef = useRef<HTMLDivElement>(null);

    const { input, pointer } = useGameControls();
    useGameLoop(input);

    // Fresh menu every time; drop focus from whatever the desktop had (the
    // terminal input) so key presses can't leak into it.
    useEffect(() => {
        useGameStore.getState().showMenu();
        (document.activeElement as HTMLElement | null)?.blur();
    }, []);

    // The arena is the real screen, in pixels.
    useEffect(() => {
        const world = worldRef.current;
        if (!world) return;
        const measure = () =>
            useGameStore.getState().setArena(world.clientWidth, world.clientHeight);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(world);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="fox" role="application" aria-label="Fox Adventure">
            <div className="fox__world" ref={worldRef} {...pointer}>
                {collectibles.map((c) => (
                    <div
                        key={c.id}
                        className={`fox-ent fox-ent--item fox-ent--${c.type.toLowerCase()}`}
                        style={at(c.pos.x, c.pos.y)}
                    >
                        <span className="fox-bob">
                            {c.type === "GEM" ? <Gem size={16} /> : <Star size={16} />}
                        </span>
                    </div>
                ))}

                {powerUps.map((u) => (
                    <div
                        key={u.id}
                        className={`fox-ent fox-ent--power fox-ent--${u.type.toLowerCase()}`}
                        style={at(u.pos.x, u.pos.y)}
                    >
                        <span className="fox-bob">
                            {u.type === "SHIELD" ? <Shield size={18} /> : <Zap size={18} />}
                        </span>
                    </div>
                ))}

                {enemies.map((e) => {
                    const Icon = ENEMY_ICON[e.type];
                    return (
                        <div
                            key={e.id}
                            className={`fox-ent fox-ent--enemy fox-ent--${e.type.toLowerCase()} ${
                                e.stunUntil > time ? "is-stunned" : ""
                            }`}
                            style={at(e.pos.x, e.pos.y)}
                        >
                            <Icon size={18} />
                        </div>
                    );
                })}

                <Player />

                {popups.map((t) => (
                    <div key={t.id} className="fox-pop-pos" style={at(t.pos.x, t.pos.y)}>
                        <span className={`fox-pop fox-pop--${t.tone}`}>{t.text}</span>
                    </div>
                ))}
            </div>

            {status !== "MENU" && <GameHUD />}
            <GameOverlay />
        </div>
    );
};

export default FoxGame;
