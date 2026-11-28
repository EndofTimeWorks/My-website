import { APPS, GAME, LINKS } from "./catalog";
import { useWm } from "./wm";

export type LaunchResult =
    | { kind: "app"; title: string }
    | { kind: "link"; title: string; href: string }
    | { kind: "game" }
    | null;

// Move keyboard focus into a window once it has rendered, so opening an app
// with Enter doesn't leave focus on the icon behind it.
const focusWindow = (id: string) =>
    window.requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`[data-win="${id}"]`)?.focus(),
    );

export const launchApp = (id: string) => {
    const app = APPS.find((candidate) => candidate.id === id);
    if (!app) return;
    useWm.getState().open(app.id, app.size);
    focusWindow(app.id);
};

export const launch = (name: string): LaunchResult => {
    const key = name.toLowerCase();

    const app = APPS.find((candidate) => candidate.id === key);
    if (app) {
        useWm.getState().open(app.id, app.size);
        focusWindow(app.id);
        return { kind: "app", title: app.title };
    }

    const link = LINKS.find((candidate) => candidate.id === key);
    if (link) {
        window.open(link.href, "_blank", "noopener,noreferrer");
        return { kind: "link", title: link.title, href: link.href };
    }

    if (key === GAME.id || key === "parkour") {
        useWm.getState().setGame(true);
        return { kind: "game" };
    }

    return null;
};
