import { describe, expect, it } from "vitest";
import { airTime, createWorld, GRAVITY, JUMP_V, score, step, type Input, type World } from "./sim";

const DT = 1 / 120;
const none: Input = { jumpPressed: false, jumpHeld: false };

const run = (w: World, seconds: number, input: (w: World, i: number) => Input) => {
    const steps = Math.round(seconds / DT);
    for (let i = 0; i < steps && w.alive; i++) step(w, DT, input(w, i));
};

// A player who looks ahead: takes off so one jump lands mid-way along the
// next platform (never later than the edge). If the generator ever makes a gap
// that a single jump can't clear, this bot dies.
const lookahead = (w: World): Input => {
    const f = w.fox;
    if (!f.onGround) return { jumpPressed: false, jumpHeld: true };
    const here = w.platforms.find((p) => f.x >= p.x && f.x <= p.x + p.w);
    if (!here) return { jumpPressed: false, jumpHeld: true };
    const next = w.platforms.find((p) => p.x > here.x);
    if (!next) return { jumpPressed: false, jumpHeld: true };

    const reach = w.speed * airTime(here.y - next.y);
    const aim = next.x + next.w / 2;
    const takeoff = Math.min(aim - reach, here.x + here.w - w.speed * DT * 1.5);
    return { jumpPressed: f.x >= takeoff, jumpHeld: true };
};

describe("level generation", () => {
    for (const H of [360, 720, 1080]) {
        it(`a single-jump bot with lookahead never falls (screen height ${H})`, () => {
            for (let seed = 1; seed <= 6; seed++) {
                const w = createWorld(1280, H, seed);
                run(w, 240, (world) => lookahead(world));
                expect(w.alive, `seed ${seed} died after ${w.hopped} hops`).toBe(true);
                expect(w.hopped).toBeGreaterThan(80);
            }
        });
    }

    it("is deterministic for a given seed", () => {
        const a = createWorld(1280, 720, 42);
        const b = createWorld(1280, 720, 42);
        expect(a.platforms.map((p) => [p.x, p.y, p.w])).toEqual(b.platforms.map((p) => [p.x, p.y, p.w]));
    });
});

describe("feel", () => {
    it("running off the end with no input is a game over", () => {
        const w = createWorld(1280, 720);
        run(w, 20, () => none);
        expect(w.alive).toBe(false);
    });

    it("coyote time: a jump pressed just after leaving the edge still works", () => {
        const w = createWorld(1280, 720);
        const edge = w.platforms[0].x + w.platforms[0].w;
        // run until the fox has just left the platform
        while (w.fox.onGround || w.fox.x < edge) step(w, DT, none);
        expect(w.fox.onGround).toBe(false);
        step(w, DT, { jumpPressed: true, jumpHeld: true });
        expect(w.fox.vy).toBeLessThan(0);
        expect(w.fox.jumps).toBe(1);
    });

    it("jump buffer: pressing slightly before landing jumps on touchdown", () => {
        const w = createWorld(1280, 720);
        step(w, DT, { jumpPressed: true, jumpHeld: true }); // take off
        let pressed = false;
        let jumpedAfterLanding = false;
        for (let i = 0; i < 400; i++) {
            const f = w.fox;
            // press again while still airborne and close to the ground (after the double-jump is used up)
            if (!pressed && f.vy > 400 && f.jumps === 1) {
                step(w, DT, { jumpPressed: true, jumpHeld: true });
                pressed = true;
                // that consumed the double jump; now fall and press once more just before landing
                continue;
            }
            const nearGround = f.vy > 0 && f.y > w.platforms[0].y - 25;
            step(w, DT, { jumpPressed: pressed && nearGround && !jumpedAfterLanding, jumpHeld: true });
            if (pressed && nearGround) jumpedAfterLanding = true;
            if (jumpedAfterLanding && w.fox.vy < 0 && w.fox.onGround === false && w.fox.jumps === 1) break;
        }
        expect(jumpedAfterLanding).toBe(true);
        expect(w.fox.jumps).toBe(1);
    });

    it("releasing early gives a shorter hop", () => {
        const apex = (hold: boolean) => {
            const w = createWorld(1280, 720);
            const top = w.fox.y;
            let min = top;
            step(w, DT, { jumpPressed: true, jumpHeld: true });
            for (let i = 0; i < 200; i++) {
                step(w, DT, { jumpPressed: false, jumpHeld: hold });
                min = Math.min(min, w.fox.y);
            }
            return top - min;
        };
        const full = apex(true);
        const short = apex(false);
        expect(full).toBeGreaterThan(110);
        expect(full).toBeCloseTo((JUMP_V * JUMP_V) / (2 * GRAVITY), -1);
        expect(short).toBeLessThan(full * 0.6);
    });

    it("double jump climbs higher than a single jump", () => {
        const single = createWorld(1280, 720);
        const dbl = createWorld(1280, 720);
        const topOf = (w: World, second: boolean) => {
            const start = w.fox.y;
            let min = start;
            step(w, DT, { jumpPressed: true, jumpHeld: true });
            for (let i = 0; i < 300; i++) {
                const press = second && i === 40; // mid-air
                step(w, DT, { jumpPressed: press, jumpHeld: true });
                min = Math.min(min, w.fox.y);
            }
            return start - min;
        };
        expect(topOf(dbl, true)).toBeGreaterThan(topOf(single, false) + 20);
    });

    it("stars are collectable and count toward the score", () => {
        const w = createWorld(1280, 720);
        const before = score(w);
        w.stars.push({ x: w.fox.x + 5, y: w.fox.y - 14, taken: false });
        step(w, DT, none);
        expect(w.starsTaken).toBe(1);
        expect(score(w)).toBeGreaterThan(before);
    });
});
