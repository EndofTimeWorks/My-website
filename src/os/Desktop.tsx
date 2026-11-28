import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import FoxParkour from "@/games/fox-parkour/FoxParkour";
import { APP_DEFS } from "./apps";
import { GAME, LINKS } from "./catalog";
import { launch, launchApp } from "./launch";
import Taskbar from "./Taskbar";
import Window from "./Window";
import { useWm } from "./wm";

const KONAMI = [
    "ArrowUp",
    "ArrowUp",
    "ArrowDown",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "b",
    "a",
];

// Touch screens and the narrow (phone) layout open on a single tap; a desktop
// pointer selects first and opens on double-click.
const singleTap = () =>
    window.matchMedia("(pointer: coarse), (max-width: 720px)").matches;

interface DesktopIcon {
    id: string;
    title: string;
    Icon: LucideIcon;
    run?: () => void;
    href?: string;
}

const icons: DesktopIcon[] = [
    ...APP_DEFS.map((app) => ({
        id: app.id,
        title: app.title,
        Icon: app.icon,
        run: () => launchApp(app.id),
    })),
    ...LINKS.map((link) => ({
        id: link.id,
        title: link.title,
        Icon: link.icon,
        href: link.href,
    })),
    {
        id: GAME.id,
        title: GAME.title,
        Icon: GAME.icon,
        run: () => launch("game"),
    },
];

const Desktop = () => {
    const wins = useWm((state) => state.wins);
    const gameActive = useWm((state) => state.gameActive);
    const [selected, setSelected] = useState<string | null>(null);

    useEffect(() => {
        const { open, reclamp, setGame } = useWm.getState();
        const linked = APP_DEFS.find(
            (app) => `/${app.id}` === window.location.pathname,
        );
        const terminal = APP_DEFS.find((app) => app.id === "terminal");
        if (terminal && !useWm.getState().wins.terminal) {
            open(terminal.id, terminal.size);
        }
        if (linked && linked.id !== "terminal") open(linked.id, linked.size);

        let index = 0;
        const onKey = (event: KeyboardEvent) => {
            index = event.key === KONAMI[index] ? index + 1 : 0;
            if (index === KONAMI.length) {
                index = 0;
                setGame(true);
            }
        };

        window.addEventListener("resize", reclamp);
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("resize", reclamp);
            window.removeEventListener("keydown", onKey);
        };
    }, []);

    return (
        <div className="os-root">
            <a className="os-skip" href="/?view=plain">
                switch to plain view
            </a>
            <h1 className="os-sr">endoftime.works desktop</h1>

            <div className="os-wall" onPointerDown={() => setSelected(null)}>
                <span className="os-ver">endoftime.works &middot; EndOS 1.0</span>
            </div>

            <div className="os-icons">
                {icons.map(({ id, title, Icon, run, href }) =>
                    href ? (
                        <a
                            key={id}
                            className="os-icon"
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <Icon size={30} aria-hidden="true" />
                            <span>{title}</span>
                            <span className="os-sr">(opens in a new tab)</span>
                        </a>
                    ) : (
                        <button
                            key={id}
                            type="button"
                            className={`os-icon ${selected === id ? "is-selected" : ""}`}
                            // detail is 0 for Enter/Space, so keyboard users open
                            // straight away instead of "selecting" first
                            onClick={(event) =>
                                event.detail === 0 || singleTap()
                                    ? run?.()
                                    : setSelected(id)
                            }
                            onDoubleClick={run}
                        >
                            <Icon size={30} aria-hidden="true" />
                            <span>{title}</span>
                        </button>
                    ),
                )}
            </div>

            {APP_DEFS.filter((app) => wins[app.id]).map((app) => (
                <Window key={app.id} app={app} />
            ))}

            <Taskbar />

            {gameActive && (
                <>
                    <FoxParkour />
                    <button
                        type="button"
                        className="os-exit-game"
                        onClick={() => useWm.getState().setGame(false)}
                    >
                        exit game
                    </button>
                </>
            )}
        </div>
    );
};

export default Desktop;
