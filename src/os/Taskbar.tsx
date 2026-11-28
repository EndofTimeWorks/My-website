import { useEffect, useRef, useState } from "react";
import { Power, SunMoon } from "lucide-react";
import { APP_DEFS } from "./apps";
import { GAME, LINKS } from "./catalog";
import { launch, launchApp } from "./launch";
import { useTheme } from "./theme";
import { BOOT_KEY } from "./terminal/commands";
import { useWm } from "./wm";

const useClock = () => {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 10_000);
        return () => window.clearInterval(timer);
    }, []);

    return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const Taskbar = () => {
    const wins = useWm((state) => state.wins);
    const focused = useWm((state) => state.focused);
    const [menu, setMenu] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const clock = useClock();
    const [theme, cycleTheme] = useTheme();

    useEffect(() => {
        if (!menu) return;

        const away = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setMenu(false);
        };
        const esc = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMenu(false);
        };

        document.addEventListener("pointerdown", away);
        document.addEventListener("keydown", esc);
        return () => {
            document.removeEventListener("pointerdown", away);
            document.removeEventListener("keydown", esc);
        };
    }, [menu]);

    const toggleTask = (id: (typeof APP_DEFS)[number]["id"]) => {
        const { minimize } = useWm.getState();
        const win = wins[id];
        if (win && !win.minimized && focused === id) minimize(id);
        else launchApp(id);
    };

    return (
        <div ref={root}>
            {menu && (
                <nav className="os-menu" aria-label="start menu">
                    <h2>apps</h2>
                    {APP_DEFS.map((app) => (
                        <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                                launchApp(app.id);
                                setMenu(false);
                            }}
                        >
                            <app.icon size={16} aria-hidden="true" />
                            {app.title}
                            <small>{app.blurb}</small>
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => {
                            launch("game");
                            setMenu(false);
                        }}
                    >
                        <GAME.icon size={16} aria-hidden="true" />
                        {GAME.title}
                    </button>

                    <h2>elsewhere</h2>
                    {LINKS.map((link) => (
                        <a
                            key={link.id}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setMenu(false)}
                        >
                            <link.icon size={16} aria-hidden="true" />
                            {link.title}
                            <small>{link.blurb}</small>
                        </a>
                    ))}

                    <h2>system</h2>
                    <button type="button" onClick={cycleTheme}>
                        <SunMoon size={16} aria-hidden="true" />
                        theme
                        <small>{theme}</small>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            sessionStorage.removeItem(BOOT_KEY);
                            window.location.reload();
                        }}
                    >
                        <Power size={16} aria-hidden="true" />
                        reboot
                    </button>
                </nav>
            )}

            <div className="os-bar">
                <button
                    type="button"
                    className="os-start"
                    aria-expanded={menu}
                    aria-haspopup="true"
                    onClick={() => setMenu((open) => !open)}
                >
                    <span>endOS</span>
                </button>

                <div className="os-tasks">
                    {APP_DEFS.filter((app) => wins[app.id]).map((app) => {
                        const win = wins[app.id]!;
                        return (
                            <button
                                key={app.id}
                                type="button"
                                className={`os-task ${
                                    focused === app.id && !win.minimized ? "is-active" : ""
                                } ${win.minimized ? "is-min" : ""}`}
                                onClick={() => toggleTask(app.id)}
                            >
                                <app.icon size={14} aria-hidden="true" />
                                <span>{app.title}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="os-tray">{clock}</div>
            </div>
        </div>
    );
};

export default Taskbar;
