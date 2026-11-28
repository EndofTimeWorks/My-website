import { useEffect, type RefObject } from "react";
import useGameStore from "../state/gameStore";
import { keyDirection, type GameInput } from "./useGameControls";

const MAX_STEP_MS = 50; // a slow frame never teleports anything through a wall

export const useGameLoop = (input: RefObject<GameInput>) => {
    useEffect(() => {
        let frame = 0;
        let last = 0;

        const step = (now: number) => {
            const dt = last ? Math.min(now - last, MAX_STEP_MS) : 0;
            last = now;

            const state = useGameStore.getState();
            if (state.status === "PLAYING") {
                state.tick(dt, {
                    dir: keyDirection(input.current.keys),
                    target: input.current.target,
                });
            }

            frame = requestAnimationFrame(step);
        };

        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [input]);
};
