// Fox Parkour simulation. Plain data + a step function, no React, so it can be
// tested without a browser. Units are CSS pixels and seconds.

export const GRAVITY = 2600;
export const JUMP_V = 820;
export const DOUBLE_V = 700;
export const START_SPEED = 250;
export const MAX_SPEED = 400;

const COYOTE = 0.1; // can still jump this long after running off an edge
const BUFFER = 0.12; // a jump pressed this early still counts on landing
const JUMP_CUT = 0.45; // releasing early shortens the jump
const LAND_SLACK_X = 6;
const LAND_SLACK_Y = 4;
const STAR_R = 26;

export interface Platform {
    id: number;
    x: number;
    y: number;
    w: number;
    title: string;
}

export interface Star {
    x: number;
    y: number;
    taken: boolean;
}

export interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    max: number;
    size: number;
    color: string;
}

export interface FloatText {
    x: number;
    y: number;
    text: string;
    life: number;
}

export interface Fox {
    x: number;
    y: number; // feet
    vy: number;
    onGround: boolean;
    jumps: number;
    coyote: number;
    buffer: number;
    cut: boolean;
    squash: number;
    stretch: number;
    landedOn: number;
}

export interface World {
    W: number;
    H: number;
    t: number;
    speed: number;
    fox: Fox;
    startX: number;
    platforms: Platform[];
    stars: Star[];
    particles: Particle[];
    texts: FloatText[];
    starsTaken: number;
    hopped: number;
    alive: boolean;
    nextId: number;
    seed: number;
}

export interface Input {
    jumpPressed: boolean; // edge: true only on the step the button went down
    jumpHeld: boolean;
}

const TITLES = [
    "readme.txt",
    "untitled",
    "bork.exe",
    "my computer",
    "recycle bin",
    "notepad",
    "minesweeper",
    "do not open",
    "cute.png",
    "snacks.doc",
    "Error",
    "nap.exe",
    "homework (final)",
    "totally safe.exe",
    "fox.sys",
];

const WHEE = ["wheee!", "hop!", "boing!", "yip!", "nyoom", ">:3", "heehee"];

// small deterministic RNG so tests are reproducible
const rng = (w: World) => {
    w.seed = (w.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(w.seed ^ (w.seed >>> 15), 1 | w.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (w: World, a: number, b: number) => a + rng(w) * (b - a);

const speedAt = (t: number) => Math.min(MAX_SPEED, START_SPEED + t * 4);

// seconds a single jump keeps you airborne before you come back down to a
// platform that is `rise` px higher (negative = lower)
export const airTime = (rise: number) => {
    const disc = JUMP_V * JUMP_V - 2 * GRAVITY * rise;
    return disc <= 0 ? 0 : (JUMP_V + Math.sqrt(disc)) / GRAVITY;
};

const addPlatform = (w: World) => {
    const last = w.platforms[w.platforms.length - 1];
    const minY = w.H * 0.4;
    const maxY = w.H * 0.85;
    const wantRise = between(w, -90, 85);
    const y = Math.min(Math.max(last.y - wantRise, minY), maxY);
    const rise = last.y - y;

    // Every gap is reachable with one jump (double jump is a bonus): the gap
    // never exceeds 72% of the distance a single jump covers at the speed the
    // fox will have by then.
    const speed = speedAt(w.t + 4);
    const gapMax = Math.max(70, 0.72 * speed * airTime(rise));
    const gap = between(w, 60, gapMax);
    const width = between(w, 160, 380);
    const x = last.x + last.w + gap;

    w.platforms.push({ id: w.nextId++, x, y, w: width, title: TITLES[Math.floor(rng(w) * TITLES.length)] });

    const roll = rng(w);
    if (roll < 0.28) {
        // a little arc of stars over the gap
        const n = 4;
        for (let i = 0; i < n; i++) {
            const k = (i + 1) / (n + 1);
            const sx = last.x + last.w + gap * k;
            const arc = Math.sin(k * Math.PI);
            const base = last.y + (y - last.y) * k;
            w.stars.push({ x: sx, y: base - 50 - arc * 70, taken: false });
        }
    } else if (roll < 0.62) {
        const n = 1 + Math.floor(rng(w) * 3);
        for (let i = 0; i < n; i++) {
            w.stars.push({ x: x + width * ((i + 1) / (n + 1)), y: y - 48 - rng(w) * 30, taken: false });
        }
    }
};

export const createWorld = (W: number, H: number, seed = 1): World => {
    const startY = H * 0.65;
    const w: World = {
        W,
        H,
        t: 0,
        speed: START_SPEED,
        fox: {
            x: 120,
            y: startY,
            vy: 0,
            onGround: true,
            jumps: 0,
            coyote: COYOTE,
            buffer: 0,
            cut: false,
            squash: 0,
            stretch: 0,
            landedOn: 0,
        },
        startX: 120,
        platforms: [{ id: 0, x: -300, y: startY, w: 900, title: "start.exe" }],
        stars: [],
        particles: [],
        texts: [],
        starsTaken: 0,
        hopped: 0,
        alive: true,
        nextId: 1,
        seed,
    };
    while (w.platforms[w.platforms.length - 1].x < W + 800) addPlatform(w);
    return w;
};

export const score = (w: World) =>
    Math.max(0, Math.floor((w.fox.x - w.startX) / 20)) + w.starsTaken * 5;

const puff = (w: World, x: number, y: number, n: number, color = "#fff") => {
    for (let i = 0; i < n; i++) {
        w.particles.push({
            x,
            y,
            vx: between(w, -70, 70),
            vy: between(w, -90, -20),
            life: 0.35,
            max: 0.35,
            size: between(w, 2, 5),
            color,
        });
    }
};

export const step = (w: World, dt: number, input: Input) => {
    if (!w.alive) return;

    w.t += dt;
    w.speed = speedAt(w.t);
    const f = w.fox;

    f.buffer = input.jumpPressed ? BUFFER : Math.max(0, f.buffer - dt);
    f.coyote = f.onGround ? COYOTE : Math.max(0, f.coyote - dt);

    if (f.buffer > 0) {
        if (f.onGround || f.coyote > 0) {
            f.vy = -JUMP_V;
            f.onGround = false;
            f.coyote = 0;
            f.buffer = 0;
            f.jumps = 1;
            f.cut = false;
            f.stretch = 1;
            puff(w, f.x, f.y, 5);
        } else if (f.jumps < 2) {
            f.vy = -DOUBLE_V;
            f.jumps = 2;
            f.cut = false;
            f.buffer = 0;
            f.stretch = 1;
            puff(w, f.x, f.y - 12, 8, "#ffff55");
            w.texts.push({
                x: f.x,
                y: f.y - 44,
                text: WHEE[Math.floor(rng(w) * WHEE.length)],
                life: 0.8,
            });
        }
    }

    // let go early = short hop
    if (!input.jumpHeld && !f.cut && f.vy < -JUMP_V * 0.4) {
        f.vy *= JUMP_CUT;
        f.cut = true;
    }

    const prevY = f.y;
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    f.x += w.speed * dt;

    const wasGrounded = f.onGround;
    f.onGround = false;
    if (f.vy >= 0) {
        for (const p of w.platforms) {
            if (
                f.x >= p.x - LAND_SLACK_X &&
                f.x <= p.x + p.w + LAND_SLACK_X &&
                prevY <= p.y + LAND_SLACK_Y &&
                f.y >= p.y
            ) {
                f.y = p.y;
                f.vy = 0;
                f.onGround = true;
                f.jumps = 0;
                if (!wasGrounded) {
                    f.squash = 1;
                    puff(w, f.x, f.y, 6);
                }
                if (p.id !== f.landedOn) {
                    f.landedOn = p.id;
                    if (p.id !== 0) w.hopped++;
                }
                break;
            }
        }
    }

    f.squash = Math.max(0, f.squash - dt * 6);
    f.stretch = Math.max(0, f.stretch - dt * 5);

    for (const s of w.stars) {
        if (!s.taken && Math.hypot(s.x - f.x, s.y - (f.y - 14)) < STAR_R) {
            s.taken = true;
            w.starsTaken++;
            puff(w, s.x, s.y, 6, "#ffff55");
        }
    }

    while (w.platforms[w.platforms.length - 1].x < f.x + w.W + 800) addPlatform(w);
    const cull = f.x - w.W;
    w.platforms = w.platforms.filter((p) => p.x + p.w > cull);
    w.stars = w.stars.filter((s) => s.x > cull);

    for (const p of w.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 400 * dt;
        p.life -= dt;
    }
    w.particles = w.particles.filter((p) => p.life > 0);
    for (const t of w.texts) {
        t.y -= 30 * dt;
        t.life -= dt;
    }
    w.texts = w.texts.filter((t) => t.life > 0);

    if (f.y > w.H + 80) w.alive = false;
};
