import { useEffect, useState } from "react";
import FoxGame from "@/games/fox-adventure/components/FoxGame";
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

const coarse = () => window.matchMedia("(pointer: coarse)").matches;

const icons = [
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
        run: () => launch(link.id),
    })),
    {
        id: GAME.id,
        title: GAME.title,
        Icon: GAME.icon,
        run: () => launch("game"),
    },
];

const Fox = () => (
    <svg className="os-fox" viewBox="0 0 200 200" aria-hidden="true">
        <path
            className="head"
            d="M18 26 L72 70 L128 70 L182 26 L172 124 L100 188 L28 124 Z"
        />
        <path className="visor" d="M42 102 L158 102 L148 124 L52 124 Z" />
        <path className="nose" d="M92 160 L108 160 L100 172 Z" />
    </svg>
);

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
            <div className="os-wall" onPointerDown={() => setSelected(null)}>
                <Fox />
                <div className="os-brand">
                    <strong>endoftime.works</strong>
                    EndOS 1.0
                </div>
            </div>

            <div className="os-icons">
                {icons.map(({ id, title, Icon, run }) => (
                    <button
                        key={id}
                        type="button"
                        className={`os-icon ${selected === id ? "is-selected" : ""}`}
                        onClick={() => (coarse() ? run() : setSelected(id))}
                        onDoubleClick={run}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") run();
                        }}
                    >
                        <Icon size={30} aria-hidden="true" />
                        <span>{title}</span>
                    </button>
                ))}
            </div>

            {APP_DEFS.filter((app) => wins[app.id]).map((app) => (
                <Window key={app.id} app={app} />
            ))}

            <Taskbar />

            {gameActive && (
                <>
                    <FoxGame />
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
