import { useEffect, useMemo, useRef, type PointerEvent, type RefObject } from "react";
import type { Vec } from "@/types/game";
import useGameStore from "../state/gameStore";

export interface GameInput {
    keys: Set<string>;
    target: Vec | null;
}

const GAME_KEYS = new Set([
    "arrowup",
    "arrowdown",
    "arrowleft",
    "arrowright",
    "w",
    "a",
    "s",
    "d",
]);

export const keyDirection = (keys: Set<string>): Vec => {
    let x = 0;
    let y = 0;
    if (keys.has("arrowup") || keys.has("w")) y -= 1;
    if (keys.has("arrowdown") || keys.has("s")) y += 1;
    if (keys.has("arrowleft") || keys.has("a")) x -= 1;
    if (keys.has("arrowright") || keys.has("d")) x += 1;
    const len = Math.hypot(x, y);
    return len === 0 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
};

export const useGameControls = () => {
    const input: RefObject<GameInput> = useRef({ keys: new Set<string>(), target: null });

    useEffect(() => {
        const state = input.current;

        const release = () => {
            state.keys.clear();
            state.target = null;
        };

        const onKeyDown = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            const { status, pause, resume } = useGameStore.getState();

            if (GAME_KEYS.has(key) && (status === "PLAYING" || status === "PAUSED")) {
                event.preventDefault();
            }

            if (key === "escape" || key === "p") {
                if (event.repeat) return;
                if (status === "PLAYING") pause();
                else if (status === "PAUSED") resume();
                return;
            }

            state.keys.add(key);
        };

        const onKeyUp = (event: KeyboardEvent) => {
            state.keys.delete(event.key.toLowerCase());
        };

        // Leaving the tab or window must not leave a key "held", and must not
        // let enemies keep chasing a player who isn't looking.
        const onAway = () => {
            release();
            useGameStore.getState().pause();
        };
        const onVisibility = () => {
            if (document.hidden) onAway();
        };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onAway);
        document.addEventListener("visibilitychange", onVisibility);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", onAway);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);

    // Hold the mouse button or a finger anywhere to run toward that point.
    const pointer = useMemo(() => {
        const aim = (event: PointerEvent<HTMLElement>) => {
            const box = event.currentTarget.getBoundingClientRect();
            input.current.target = { x: event.clientX - box.left, y: event.clientY - box.top };
        };

        return {
            onPointerDown: (event: PointerEvent<HTMLElement>) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                aim(event);
            },
            onPointerMove: (event: PointerEvent<HTMLElement>) => {
                if (input.current.target) aim(event);
            },
            onPointerUp: () => {
                input.current.target = null;
            },
            onPointerCancel: () => {
                input.current.target = null;
            },
        };
    }, []);

    return { input, pointer };
};
