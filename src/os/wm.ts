import { create } from "zustand";

export type AppId = "terminal" | "about" | "projects" | "music";

export interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface WinState extends Rect {
    id: AppId;
    z: number;
    minimized: boolean;
    maximized: boolean;
    prev: Rect | null;
}

// keep in sync with --os-bar in os.css
export const TASKBAR_H = 40;
export const MIN_W = 320;
export const MIN_H = 200;
const GRAB = 140; // how much titlebar must stay on screen

const viewport = () => ({
    w: window.innerWidth,
    h: Math.max(window.innerHeight - TASKBAR_H, 0),
});

export const clampRect = (rect: Rect): Rect => {
    const vp = viewport();
    const w = Math.min(Math.max(rect.w, MIN_W), Math.max(vp.w, MIN_W));
    const h = Math.min(Math.max(rect.h, MIN_H), Math.max(vp.h, MIN_H));
    return {
        w,
        h,
        x: Math.min(Math.max(rect.x, GRAB - w), Math.max(vp.w - GRAB, 0)),
        y: Math.min(Math.max(rect.y, 0), Math.max(vp.h - 36, 0)),
    };
};

interface WmState {
    wins: Partial<Record<AppId, WinState>>;
    zTop: number;
    focused: AppId | null;
    gameActive: boolean;
    open: (id: AppId, size: { w: number; h: number }) => void;
    close: (id: AppId) => void;
    focus: (id: AppId) => void;
    minimize: (id: AppId) => void;
    toggleMaximize: (id: AppId) => void;
    setRect: (id: AppId, rect: Rect) => void;
    reclamp: () => void;
    setGame: (active: boolean) => void;
}

const topVisible = (wins: WmState["wins"], skip?: AppId): AppId | null => {
    let best: WinState | null = null;
    for (const win of Object.values(wins)) {
        if (!win || win.minimized || win.id === skip) continue;
        if (!best || win.z > best.z) best = win;
    }
    return best?.id ?? null;
};

export const useWm = create<WmState>((set) => ({
    wins: {},
    zTop: 0,
    focused: null,
    gameActive: false,

    open: (id, size) =>
        set((state) => {
            const existing = state.wins[id];
            const z = state.zTop + 1;

            if (existing) {
                return {
                    zTop: z,
                    focused: id,
                    wins: {
                        ...state.wins,
                        [id]: { ...existing, minimized: false, z },
                    },
                };
            }

            const vp = viewport();
            const offset = Object.keys(state.wins).length * 28;
            const w = Math.min(size.w, vp.w - 24);
            const h = Math.min(size.h, vp.h - 24);
            const rect = clampRect({
                w,
                h,
                x: Math.round((vp.w - w) / 2) + offset - 60,
                y: Math.round((vp.h - h) / 2) + offset - 20,
            });

            return {
                zTop: z,
                focused: id,
                wins: {
                    ...state.wins,
                    [id]: {
                        id,
                        ...rect,
                        z,
                        minimized: false,
                        maximized: false,
                        prev: null,
                    },
                },
            };
        }),

    close: (id) =>
        set((state) => {
            const wins = { ...state.wins };
            delete wins[id];
            return { wins, focused: topVisible(wins) };
        }),

    focus: (id) =>
        set((state) => {
            const win = state.wins[id];
            if (!win || state.focused === id) return state;
            const z = state.zTop + 1;
            return {
                zTop: z,
                focused: id,
                wins: { ...state.wins, [id]: { ...win, z } },
            };
        }),

    minimize: (id) =>
        set((state) => {
            const win = state.wins[id];
            if (!win) return state;
            const wins = { ...state.wins, [id]: { ...win, minimized: true } };
            return { wins, focused: topVisible(wins, id) };
        }),

    toggleMaximize: (id) =>
        set((state) => {
            const win = state.wins[id];
            if (!win) return state;
            const next: WinState = win.maximized
                ? { ...win, ...(win.prev ?? {}), maximized: false, prev: null }
                : {
                      ...win,
                      maximized: true,
                      prev: { x: win.x, y: win.y, w: win.w, h: win.h },
                  };
            return { wins: { ...state.wins, [id]: next } };
        }),

    setRect: (id, rect) =>
        set((state) => {
            const win = state.wins[id];
            if (!win) return state;
            return {
                wins: { ...state.wins, [id]: { ...win, ...clampRect(rect) } },
            };
        }),

    reclamp: () =>
        set((state) => {
            const wins: WmState["wins"] = {};
            for (const win of Object.values(state.wins)) {
                if (win) wins[win.id] = { ...win, ...clampRect(win) };
            }
            return { wins };
        }),

    setGame: (gameActive) => set({ gameActive }),
}));
