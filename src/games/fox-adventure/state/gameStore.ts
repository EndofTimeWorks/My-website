import { create } from "zustand";
import type {
    ActivePowerUp,
    Collectible,
    Enemy,
    EnemyType,
    GameState,
    PlayerState,
    PowerUp,
    Popup,
    Vec,
} from "@/types/game";

// Everything is in CSS pixels. Hitboxes are smaller than the sprites so a hit
// always looks like a hit.
export const PLAYER_R = 16;
const ENEMY_R = 11;
const ITEM_R = 14;

const PLAYER_SPEED = 300; // px/s
const ACCEL = 14; // how fast velocity chases the input (1/s)
const BOOST = 1.5;
const DAMAGE = 20;
const HIT_INVINCIBLE_MS = 1200;
const HIT_FLASH_MS = 350;
const KNOCKBACK = 520; // px/s, decays quickly
const ENEMY_STUN_MS = 800;
const POWER_MS = 5000;
const GRACE_MS = 2200; // nothing chases you for the first couple of seconds
const MARGIN = 36;
const BEST_KEY = "fox-adventure-best";

const ENEMY_SPEED_MULT: Record<EnemyType, number> = {
    WOLF: 1,
    OWL: 1.15,
    HUNTER: 0.7,
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

let nextId = 0;
const makeId = (prefix: string) => `${prefix}-${++nextId}`;

const readBest = () => {
    try {
        return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
        return 0;
    }
};

const writeBest = (value: number) => {
    try {
        localStorage.setItem(BEST_KEY, String(value));
    } catch {
        // best score is a nicety; ignore storage failures
    }
};

const randomPoint = (arena: { w: number; h: number }, avoid: Vec, minDist: number): Vec => {
    let point: Vec = { x: arena.w / 2, y: arena.h / 2 };
    for (let i = 0; i < 12; i++) {
        point = {
            x: rand(MARGIN, Math.max(arena.w - MARGIN, MARGIN + 1)),
            y: rand(MARGIN + 60, Math.max(arena.h - MARGIN, MARGIN + 61)),
        };
        if (dist(point, avoid) >= minDist) return point;
    }
    return point;
};

const edgePoint = (arena: { w: number; h: number }, avoid: Vec): Vec => {
    let point: Vec = { x: -20, y: arena.h / 2 };
    for (let i = 0; i < 12; i++) {
        const side = Math.floor(Math.random() * 4);
        point =
            side === 0
                ? { x: rand(0, arena.w), y: -20 }
                : side === 1
                  ? { x: arena.w + 20, y: rand(0, arena.h) }
                  : side === 2
                    ? { x: rand(0, arena.w), y: arena.h + 20 }
                    : { x: -20, y: rand(0, arena.h) };
        if (dist(point, avoid) >= 260) return point;
    }
    return point;
};

const createPlayer = (arena: { w: number; h: number }): PlayerState => ({
    pos: { x: arena.w / 2, y: arena.h / 2 },
    vel: { x: 0, y: 0 },
    knock: { x: 0, y: 0 },
    facing: 1,
    health: 100,
    invincibleUntil: 0,
    flashUntil: 0,
    powerUps: [],
});

const createCollectible = (arena: { w: number; h: number }, avoid: Vec): Collectible => {
    const gem = Math.random() > 0.72;
    return {
        id: makeId("c"),
        type: gem ? "GEM" : "STAR",
        value: gem ? 25 : 10,
        pos: randomPoint(arena, avoid, 90),
    };
};

const createEnemy = (arena: { w: number; h: number }, avoid: Vec, level: number): Enemy => {
    const types: EnemyType[] = ["WOLF", "OWL", "HUNTER"];
    const type = types[Math.floor(Math.random() * types.length)];
    const base = Math.min(95 + level * 9, 175);
    return {
        id: makeId("e"),
        type,
        pos: edgePoint(arena, avoid),
        speed: base * ENEMY_SPEED_MULT[type],
        phase: rand(0, Math.PI * 2),
        stunUntil: 0,
        recoil: { x: 0, y: 0 },
    };
};

const createPowerUp = (arena: { w: number; h: number }, avoid: Vec): PowerUp => ({
    id: makeId("p"),
    type: Math.random() > 0.5 ? "SPEED" : "SHIELD",
    pos: randomPoint(arena, avoid, 140),
});

const popup = (text: string, tone: Popup["tone"], pos: Vec, time: number): Popup => ({
    id: makeId("t"),
    text,
    tone,
    pos: { x: pos.x, y: pos.y - 28 },
    expiresAt: time + 900,
});

const clampToArena = (pos: Vec, arena: { w: number; h: number }): Vec => ({
    x: Math.min(Math.max(pos.x, PLAYER_R), Math.max(arena.w - PLAYER_R, PLAYER_R)),
    y: Math.min(Math.max(pos.y, PLAYER_R), Math.max(arena.h - PLAYER_R, PLAYER_R)),
});

const DEFAULT_ARENA = { w: 1280, h: 720 };

const useGameStore = create<GameState>((set, get) => ({
    arena: DEFAULT_ARENA,
    player: createPlayer(DEFAULT_ARENA),
    enemies: [],
    collectibles: [],
    powerUps: [],
    popups: [],
    score: 0,
    level: 1,
    status: "MENU",
    highScore: readBest(),
    time: 0,
    nextEnemyAt: 0,
    nextCollectibleAt: 0,
    nextPowerUpAt: 0,

    setArena: (w, h) => {
        const state = get();
        if (state.arena.w === w && state.arena.h === h) return;
        const arena = { w, h };
        set({
            arena,
            player: { ...state.player, pos: clampToArena(state.player.pos, arena) },
            collectibles: state.collectibles.map((c) => ({
                ...c,
                pos: clampToArena(c.pos, arena),
            })),
            powerUps: state.powerUps.map((p) => ({ ...p, pos: clampToArena(p.pos, arena) })),
        });
    },

    start: () => {
        const { arena } = get();
        const player = createPlayer(arena);
        set({
            player,
            enemies: [],
            collectibles: Array.from({ length: 5 }, () => createCollectible(arena, player.pos)),
            powerUps: [],
            popups: [],
            score: 0,
            level: 1,
            status: "PLAYING",
            time: 0,
            nextEnemyAt: GRACE_MS,
            nextCollectibleAt: 2500,
            nextPowerUpAt: 9000,
        });
    },

    showMenu: () => {
        const { arena } = get();
        set({
            player: createPlayer(arena),
            enemies: [],
            collectibles: [],
            powerUps: [],
            popups: [],
            score: 0,
            level: 1,
            status: "MENU",
            time: 0,
        });
    },

    // Pausing zeroes movement so resuming never glides on stale velocity.
    pause: () => {
        const { status, player } = get();
        if (status !== "PLAYING") return;
        set({
            status: "PAUSED",
            player: { ...player, vel: { x: 0, y: 0 }, knock: { x: 0, y: 0 } },
        });
    },

    resume: () => {
        if (get().status === "PAUSED") set({ status: "PLAYING" });
    },

    // One update per frame, one store write per frame.
    tick: (dtMs, input) => {
        const s = get();
        if (s.status !== "PLAYING") return;

        const sec = dtMs / 1000;
        const time = s.time + dtMs;
        const { arena } = s;
        const p = s.player;

        // --- player movement: pixels, same speed in every direction
        let dir = input.dir;
        if (input.target && dir.x === 0 && dir.y === 0) {
            const dx = input.target.x - p.pos.x;
            const dy = input.target.y - p.pos.y;
            const d = Math.hypot(dx, dy);
            if (d > 10) dir = { x: dx / d, y: dy / d };
        }

        const powerUps: ActivePowerUp[] = p.powerUps.filter((u) => u.expiresAt > time);
        const boost = powerUps.some((u) => u.type === "SPEED") ? BOOST : 1;
        const shield = powerUps.some((u) => u.type === "SHIELD");

        const follow = Math.min(1, ACCEL * sec);
        const vel = {
            x: p.vel.x + (dir.x * PLAYER_SPEED * boost - p.vel.x) * follow,
            y: p.vel.y + (dir.y * PLAYER_SPEED * boost - p.vel.y) * follow,
        };
        const knockDecay = Math.max(0, 1 - 8 * sec);
        let knock = { x: p.knock.x * knockDecay, y: p.knock.y * knockDecay };

        const pos = clampToArena(
            { x: p.pos.x + (vel.x + knock.x) * sec, y: p.pos.y + (vel.y + knock.y) * sec },
            arena,
        );
        const facing: 1 | -1 = Math.abs(vel.x) > 25 ? (vel.x > 0 ? 1 : -1) : p.facing;

        // --- enemies
        let enemies = s.enemies.map((e): Enemy => {
            if (e.stunUntil > time) {
                const slide = Math.max(0, 1 - 6 * sec);
                return {
                    ...e,
                    pos: { x: e.pos.x + e.recoil.x * sec, y: e.pos.y + e.recoil.y * sec },
                    recoil: { x: e.recoil.x * slide, y: e.recoil.y * slide },
                };
            }

            let tx = pos.x;
            let ty = pos.y;
            if (e.type === "HUNTER") {
                tx += vel.x * 0.5;
                ty += vel.y * 0.5;
            }
            const dx = tx - e.pos.x;
            const dy = ty - e.pos.y;
            const d = Math.hypot(dx, dy) || 1;
            let ux = dx / d;
            let uy = dy / d;
            if (e.type === "OWL") {
                const weave = Math.sin(time / 350 + e.phase) * 0.9;
                const wx = ux - uy * weave;
                const wy = uy + ux * weave;
                const wl = Math.hypot(wx, wy) || 1;
                ux = wx / wl;
                uy = wy / wl;
            }
            return { ...e, pos: { x: e.pos.x + ux * e.speed * sec, y: e.pos.y + uy * e.speed * sec } };
        });

        // enemies shouldn't pile into a single dot
        for (let i = 0; i < enemies.length; i++) {
            for (let j = i + 1; j < enemies.length; j++) {
                const a = enemies[i];
                const b = enemies[j];
                const dx = b.pos.x - a.pos.x;
                const dy = b.pos.y - a.pos.y;
                const d = Math.hypot(dx, dy);
                const min = ENEMY_R * 2;
                if (d > 0 && d < min) {
                    const push = (min - d) / 2;
                    const nx = (dx / d) * push;
                    const ny = (dy / d) * push;
                    enemies[i] = { ...a, pos: { x: a.pos.x - nx, y: a.pos.y - ny } };
                    enemies[j] = { ...b, pos: { x: b.pos.x + nx, y: b.pos.y + ny } };
                }
            }
        }

        // --- contact
        let health = p.health;
        let invincibleUntil = p.invincibleUntil;
        let flashUntil = p.flashUntil;
        let popups = s.popups.filter((t) => t.expiresAt > time);
        const invincible = shield || invincibleUntil > time;
        let hit = false;

        enemies = enemies.map((e) => {
            if (e.stunUntil > time || dist(pos, e.pos) >= PLAYER_R + ENEMY_R) return e;
            const dx = pos.x - e.pos.x;
            const dy = pos.y - e.pos.y;
            const d = Math.hypot(dx, dy) || 1;
            const ux = dx / d;
            const uy = dy / d;

            if (!invincible && !hit) {
                hit = true;
                health = Math.max(0, health - DAMAGE);
                invincibleUntil = time + HIT_INVINCIBLE_MS;
                flashUntil = time + HIT_FLASH_MS;
                knock = { x: ux * KNOCKBACK, y: uy * KNOCKBACK };
                popups = [...popups, popup(`-${DAMAGE}`, "bad", pos, time)];
            }
            // the enemy backs off either way, so contact never repeats instantly
            return {
                ...e,
                stunUntil: time + ENEMY_STUN_MS,
                recoil: { x: -ux * 260, y: -uy * 260 },
            };
        });

        // --- pickups
        let score = s.score;
        let collectibles = s.collectibles;
        const picked = collectibles.filter((c) => dist(pos, c.pos) < PLAYER_R + ITEM_R);
        if (picked.length) {
            collectibles = collectibles.filter((c) => !picked.includes(c));
            for (const c of picked) {
                score += c.value;
                if (c.type === "GEM") health = Math.min(100, health + 8);
                popups = [...popups, popup(`+${c.value}`, "good", c.pos, time)];
            }
        }

        let field = s.powerUps;
        let active = powerUps;
        const grabbed = field.filter((u) => dist(pos, u.pos) < PLAYER_R + ITEM_R + 4);
        if (grabbed.length) {
            field = field.filter((u) => !grabbed.includes(u));
            for (const u of grabbed) {
                active = [
                    ...active.filter((a) => a.type !== u.type),
                    { type: u.type, expiresAt: time + POWER_MS },
                ];
                popups = [
                    ...popups,
                    popup(u.type === "SHIELD" ? "SHIELD" : "SPEED", "info", u.pos, time),
                ];
            }
        }

        // --- level + game over
        const level = Math.max(s.level, Math.floor(score / 100) + 1);
        if (level > s.level) popups = [...popups, popup(`LEVEL ${level}`, "info", pos, time)];

        const over = health <= 0;
        const highScore = over && score > s.highScore ? score : s.highScore;
        if (over && highScore !== s.highScore) writeBest(highScore);

        // --- spawning (game time, so pausing never skips or stacks spawns)
        let nextEnemyAt = s.nextEnemyAt;
        let nextCollectibleAt = s.nextCollectibleAt;
        let nextPowerUpAt = s.nextPowerUpAt;

        if (time >= nextEnemyAt) {
            if (enemies.length < Math.min(1 + level, 6)) {
                enemies = [...enemies, createEnemy(arena, pos, level)];
            }
            nextEnemyAt = time + Math.max(2200, 5200 - level * 350);
        }
        if (time >= nextCollectibleAt) {
            if (collectibles.length < 8) {
                collectibles = [...collectibles, createCollectible(arena, pos)];
            }
            nextCollectibleAt = time + (collectibles.length < 4 ? 900 : 2600);
        }
        if (time >= nextPowerUpAt) {
            if (field.length < 1) field = [...field, createPowerUp(arena, pos)];
            nextPowerUpAt = time + 11000;
        }

        set({
            time,
            player: {
                pos,
                vel,
                knock,
                facing,
                health,
                invincibleUntil,
                flashUntil,
                powerUps: active,
            },
            enemies,
            collectibles,
            powerUps: field,
            popups,
            score,
            level,
            highScore,
            status: over ? "GAME_OVER" : "PLAYING",
            nextEnemyAt,
            nextCollectibleAt,
            nextPowerUpAt,
        });
    },
}));

export default useGameStore;
