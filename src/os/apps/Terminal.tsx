import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
} from "react";
import { complete, execute, HOST, USER } from "../terminal/commands";
import { HOME, prettyPath } from "../terminal/fs";
import type { Line, Part } from "../terminal/types";
import { useWm } from "../wm";

interface Row {
    id: number;
    prompt?: string;
    parts: Line;
}

interface Cycle {
    stem: string;
    options: string[];
    index: number;
    last: string;
}

const WELCOME: Line[] = [
    [{ t: "EndOS 1.0", c: "acc" }, "  ·  ", { t: HOST, c: "dim" }],
    [
        { t: "type ", c: "dim" },
        { t: "help", c: "acc", run: "help" },
        { t: " to see what this thing can do.", c: "dim" },
    ],
];

const promptFor = (cwd: string) => `${USER}@${HOST}:${prettyPath(cwd)}$`;

const Piece = ({
    part,
    onRun,
}: {
    part: Part;
    onRun: (command: string) => void;
}) => {
    if (typeof part === "string") return <>{part}</>;

    const className = part.c ? `tone-${part.c}` : undefined;

    if (part.href) {
        return (
            <a
                className={`${className ?? ""} os-term__link`}
                href={part.href}
                target="_blank"
                rel="noopener noreferrer"
            >
                {part.t}
            </a>
        );
    }

    if (part.run) {
        const command = part.run;
        return (
            <button
                type="button"
                className={`${className ?? ""} os-term__run`}
                onClick={() => onRun(command)}
            >
                {part.t}
            </button>
        );
    }

    return <span className={className}>{part.t}</span>;
};

const Terminal = () => {
    const nextId = useRef(WELCOME.length);
    const [rows, setRows] = useState<Row[]>(() =>
        WELCOME.map((parts, id) => ({ id, parts })),
    );
    const [value, setValue] = useState("");
    const [cwd, setCwd] = useState(HOME);
    const [busy, setBusy] = useState(false);
    const [options, setOptions] = useState<string[]>([]);
    const [activeOption, setActiveOption] = useState(0);

    const history = useRef<string[]>([]);
    const cursor = useRef(-1);
    const cycle = useRef<Cycle | null>(null);
    const cwdRef = useRef(HOME);
    const valueRef = useRef("");
    const inputRef = useRef<HTMLInputElement>(null);
    const screenRef = useRef<HTMLDivElement>(null);
    // set by Escape so the next Tab moves focus out instead of completing
    const release = useRef(false);
    const focused = useWm((state) => state.focused === "terminal");

    const push = useCallback((incoming: Omit<Row, "id">[]) => {
        setRows((current) => [
            ...current,
            ...incoming.map((row) => ({ ...row, id: nextId.current++ })),
        ]);
    }, []);

    const changeValue = (next: string) => {
        valueRef.current = next;
        setValue(next);
    };

    const updateCwd = useCallback((path: string) => {
        cwdRef.current = path;
        setCwd(path);
    }, []);

    useEffect(() => {
        if (focused && !busy) inputRef.current?.focus();
    }, [focused, busy]);

    useEffect(() => {
        const screen = screenRef.current;
        if (screen) screen.scrollTop = screen.scrollHeight;
    }, [rows, busy, options]);

    const run = useCallback(
        async (raw: string) => {
            const command = raw.trim();
            push([{ prompt: promptFor(cwdRef.current), parts: [command] }]);
            cursor.current = -1;
            cycle.current = null;
            setOptions([]);
            if (!command) return;

            history.current = [
                command,
                ...history.current.filter((entry) => entry !== command),
            ].slice(0, 50);

            setBusy(true);
            try {
                const out = await execute(command, {
                    cwd: cwdRef.current,
                    setCwd: updateCwd,
                    history: history.current,
                    clear: () => setRows([]),
                });
                if (out.length) push(out.map((parts) => ({ parts })));
            } finally {
                setBusy(false);
            }
        },
        [push, updateCwd],
    );

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        const command = valueRef.current;
        changeValue("");
        void run(command);
    };

    const browseHistory = (direction: 1 | -1) => {
        const list = history.current;
        const next = cursor.current + direction;
        if (next >= list.length) return;
        cursor.current = Math.max(next, -1);
        changeValue(cursor.current === -1 ? "" : list[cursor.current]);
        cycle.current = null;
        setOptions([]);
    };

    const onTab = async (backwards: boolean) => {
        const active = cycle.current;

        if (active && active.last === valueRef.current) {
            const n = active.options.length;
            active.index = (active.index + (backwards ? -1 : 1) + n) % n;
            active.last = active.stem + active.options[active.index];
            changeValue(active.last);
            setActiveOption(active.index);
            return;
        }

        const snapshot = valueRef.current;
        const { stem, options: found } = await complete(snapshot, cwdRef.current);
        if (valueRef.current !== snapshot || found.length === 0) return;

        if (found.length === 1) {
            const only = found[0];
            changeValue(stem + only + (only.endsWith("/") ? "" : " "));
            cycle.current = null;
            setOptions([]);
            return;
        }

        const first = stem + found[0];
        cycle.current = { stem, options: found, index: 0, last: first };
        changeValue(first);
        setActiveOption(0);
        setOptions(found);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        // Tab completes commands, which would trap keyboard users. Escape then
        // Tab (or Shift+Tab) lets focus leave the terminal.
        if (event.key === "Escape") {
            release.current = true;
            return;
        }
        if (event.key === "Tab" && release.current) return;
        if (event.key !== "Tab" && event.key !== "Shift") release.current = false;

        if (event.key === "ArrowUp") {
            event.preventDefault();
            browseHistory(1);
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            browseHistory(-1);
        } else if (event.key === "Tab") {
            event.preventDefault();
            void onTab(event.shiftKey);
        } else if (event.ctrlKey && event.key.toLowerCase() === "l") {
            event.preventDefault();
            setRows([]);
        } else if (event.ctrlKey && event.key.toLowerCase() === "u") {
            event.preventDefault();
            changeValue("");
        } else if (event.ctrlKey && event.key.toLowerCase() === "c") {
            if (window.getSelection()?.toString()) return;
            event.preventDefault();
            push([
                {
                    prompt: promptFor(cwdRef.current),
                    parts: [`${valueRef.current}^C`],
                },
            ]);
            changeValue("");
        }
    };

    return (
        <div
            className="os-term"
            ref={screenRef}
            onClick={() => {
                if (!window.getSelection()?.toString()) inputRef.current?.focus();
            }}
        >
            <div role="log" aria-live="polite">
                {rows.map((row) => (
                    <div className="os-term__row" key={row.id}>
                        {row.prompt && (
                            <span className="os-term__prompt">{row.prompt} </span>
                        )}
                        {row.parts.map((part, i) => (
                            <Piece key={i} part={part} onRun={(c) => !busy && void run(c)} />
                        ))}
                    </div>
                ))}
            </div>

            {busy && <div className="os-term__row tone-dim">…</div>}

            <form
                className="os-term__row os-term__form"
                onSubmit={onSubmit}
                hidden={busy}
            >
                <label htmlFor="os-term-input" className="os-term__prompt">
                    {promptFor(cwd)}{" "}
                </label>
                <input
                    id="os-term-input"
                    ref={inputRef}
                    value={value}
                    onChange={(event) => {
                        changeValue(event.target.value);
                        cycle.current = null;
                        cursor.current = -1;
                        setOptions([]);
                    }}
                    onKeyDown={onKeyDown}
                    onBlur={() => {
                        release.current = false;
                    }}
                    aria-describedby="os-term-help"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                />
                <span id="os-term-help" className="os-sr">
                    Tab completes commands. Press Escape, then Tab, to leave the
                    terminal.
                </span>
            </form>

            {options.length > 1 && (
                <div className="os-term__opts" aria-label="completions">
                    {options.map((option, i) => (
                        <span
                            key={option}
                            className={
                                i === activeOption ? "is-active" : undefined
                            }
                        >
                            {option}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Terminal;
