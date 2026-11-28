export interface Vec {
    x: number;
    y: number;
}

export type EnemyType = "WOLF" | "OWL" | "HUNTER";

export interface Enemy {
    id: string;
    type: EnemyType;
    pos: Vec;
    speed: number;
    phase: number;
    stunUntil: number;
    recoil: Vec;
}

export interface Collectible {
    id: string;
    type: "STAR" | "GEM";
    value: number;
    pos: Vec;
}

export interface PowerUp {
    id: string;
    type: "SPEED" | "SHIELD";
    pos: Vec;
}

export interface ActivePowerUp {
    type: PowerUp["type"];
    expiresAt: number;
}

export interface Popup {
    id: string;
    text: string;
    tone: "good" | "bad" | "info";
    pos: Vec;
    expiresAt: number;
}

export interface PlayerState {
    pos: Vec;
    vel: Vec;
    knock: Vec;
    facing: 1 | -1;
    health: number;
    invincibleUntil: number;
    flashUntil: number;
    powerUps: ActivePowerUp[];
}

export type GameStatus = "MENU" | "PLAYING" | "PAUSED" | "GAME_OVER";

export interface TickInput {
    dir: Vec;
    target: Vec | null;
}

export interface GameState {
    arena: { w: number; h: number };
    player: PlayerState;
    enemies: Enemy[];
    collectibles: Collectible[];
    powerUps: PowerUp[];
    popups: Popup[];
    score: number;
    level: number;
    status: GameStatus;
    highScore: number;
    time: number;
    nextEnemyAt: number;
    nextCollectibleAt: number;
    nextPowerUpAt: number;

    setArena: (w: number, h: number) => void;
    tick: (dtMs: number, input: TickInput) => void;
    start: () => void;
    showMenu: () => void;
    pause: () => void;
    resume: () => void;
}
