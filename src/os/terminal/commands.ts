import { APPS, GAME, LINKS } from "../catalog";
import { loadPosts, loadRepos, loadTrack } from "../data";
import { launch } from "../launch";
import { useWm } from "../wm";
import { HOME, lookup, prettyPath, resolvePath } from "./fs";
import type { Command, Ctx, Line, Part } from "./types";

export const BOOT_KEY = "endos-boot-complete";
export const HOST = "endoftime.works";
export const USER = "guest";

const t = (text: string, c?: "dim" | "acc" | "cy" | "ok" | "err" | "mag"): Part =>
    ({ t: text, c });

const say = (...parts: Part[]): Line => parts;
const err = (text: string): Line[] => [say(t(text, "err"))];

export const tokenize = (input: string): string[] => {
    const tokens: string[] = [];
    let current = "";
    let quote: string | null = null;
    let started = false;

    for (const char of input) {
        if (quote) {
            if (char === quote) quote = null;
            else current += char;
        } else if (char === '"' || char === "'") {
            quote = char;
            started = true;
        } else if (/\s/.test(char)) {
            if (current || started) tokens.push(current);
            current = "";
            started = false;
        } else {
            current += char;
        }
    }

    if (current || started) tokens.push(current);
    return tokens;
};

const distance = (a: string, b: string) => {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        let prev = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const keep = row[j];
            row[j] = Math.min(
                row[j] + 1,
                row[j - 1] + 1,
                prev + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
            prev = keep;
        }
    }
    return row[b.length];
};

const FOX = [
    "  /\\   /\\   ",
    " /  \\_/  \\  ",
    "|  ▀   ▀  | ",
    " \\   ▼   /  ",
    "  '-._.-'   ",
];

const fmtUptime = () => {
    const secs = Math.floor(performance.now() / 1000);
    return `${Math.floor(secs / 60)}m ${secs % 60}s`;
};

const formatDate = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime())
        ? iso
        : date.toLocaleDateString("en-us", {
              year: "numeric",
              month: "short",
              day: "numeric",
          });
};

const fail = (name: string, target: string, why: string): Line[] =>
    err(`${name}: ${target}: ${why}`);

const commands: Command[] = [
    {
        name: "help",
        help: "list commands",
        run: () => [
            say(t("commands", "dim")),
            ...commands
                .filter((command) => command.help)
                .map((command) =>
                    say(
                        "  ",
                        { t: command.name, c: "acc", run: command.name },
                        " ".repeat(Math.max(10 - command.name.length, 1)),
                        t(command.help, "dim"),
                    ),
                ),
            say(t("tab completes, ↑/↓ browse history, ctrl+l clears.", "dim")),
        ],
    },
    {
        name: "ls",
        help: "list files  (-a shows hidden)",
        run: async (args, ctx) => {
            const flags = args.filter((arg) => arg.startsWith("-")).join("");
            const targets = args.filter((arg) => !arg.startsWith("-"));
            const abs = resolvePath(targets[0] ?? ".", ctx.cwd);
            const node = await lookup(abs);

            if (!node) return fail("ls", targets[0] ?? ".", "no such file or directory");
            if (!node.dir) return [say(prettyPath(abs))];

            const entries = (await node.list()).filter(
                (entry) => flags.includes("a") || !entry.name.startsWith("."),
            );
            if (entries.length === 0) return [say(t("(empty)", "dim"))];

            const parts: Part[] = entries.flatMap((entry): Part[] => {
                const path = `${abs === "/" ? "" : abs}/${entry.name}`;
                return [
                    {
                        t: entry.dir ? `${entry.name}/` : entry.name,
                        c: entry.dir ? "cy" : undefined,
                        run: `${entry.dir ? "cd" : "cat"} ${prettyPath(path)}`,
                    },
                    "  ",
                ];
            });
            return [parts];
        },
    },
    {
        name: "cd",
        help: "change directory",
        run: async (args, ctx) => {
            const abs = resolvePath(args[0] ?? "~", ctx.cwd);
            const node = await lookup(abs);
            if (!node) return fail("cd", args[0] ?? "~", "no such file or directory");
            if (!node.dir) return fail("cd", args[0] ?? "~", "not a directory");
            ctx.setCwd(abs);
            return [];
        },
    },
    {
        name: "pwd",
        help: "print working directory",
        run: (_args, ctx) => [say(ctx.cwd)],
    },
    {
        name: "cat",
        help: "print a file",
        run: async (args, ctx) => {
            if (args.length === 0) return err("cat: missing file operand");
            const out: Line[] = [];
            for (const arg of args) {
                const node = await lookup(resolvePath(arg, ctx.cwd));
                if (!node) out.push(...fail("cat", arg, "no such file or directory"));
                else if (node.dir) out.push(...fail("cat", arg, "is a directory"));
                else {
                    for (const text of (await node.read()).split("\n")) {
                        const url = text.match(/^https?:\/\/\S+$/);
                        out.push(say(url ? { t: text, c: "cy", href: text } : text));
                    }
                }
            }
            return out;
        },
    },
    {
        name: "projects",
        help: "public repos",
        run: async () => {
            const repos = await loadRepos();
            if (repos.length === 0) return [say(t("nothing public yet.", "dim"))];
            return repos.flatMap((repo): Line[] => [
                say({ t: repo.name, c: "cy", href: repo.html_url }, repo.language ? t(`  ${repo.language}`, "mag") : ""),
                say("  ", t(repo.description ?? "no description.", "dim")),
            ]);
        },
    },
    {
        name: "blog",
        help: "latest posts",
        run: async () => {
            const posts = await loadPosts().catch(() => null);
            if (!posts) {
                return [
                    say(t("couldn't reach the post index.", "err")),
                    say("read it directly: ", { t: "blog.endoftime.works", c: "cy", href: "https://blog.endoftime.works" }),
                ];
            }
            if (posts.length === 0) return [say(t("no posts yet.", "dim"))];
            return posts.flatMap((post): Line[] => [
                say({ t: post.title, c: "cy", href: post.url }, t(`  ${formatDate(post.pubDate)}`, "dim")),
                say("  ", t(post.description, "dim")),
            ]);
        },
    },
    {
        name: "music",
        help: "what's playing",
        run: async () => {
            const track = await loadTrack();
            if (!track) return [say(t("silence.", "dim"))];
            return [
                say(t(track.nowPlaying ? "now playing  " : "last played  ", track.nowPlaying ? "ok" : "dim"), `${track.name} — ${track.artist}`),
            ];
        },
    },
    {
        name: "links",
        help: "where else to find me",
        run: () =>
            LINKS.map((link) =>
                say(t(link.id.padEnd(9), "acc"), { t: link.href, c: "cy", href: link.href }),
            ),
    },
    {
        name: "open",
        help: "open an app or link  (open <name>)",
        run: (args) => {
            const name = args[0];
            if (!name) {
                const names = [...APPS.map((a) => a.id), ...LINKS.map((l) => l.id), GAME.id];
                return [say("usage: open <", t(names.join("|"), "acc"), ">")];
            }
            const result = launch(name);
            if (!result) return err(`open: ${name}: no such app`);
            if (result.kind === "link") {
                return [say("opening ", { t: result.href, c: "cy", href: result.href })];
            }
            return [say(t(`opening ${result.kind === "app" ? result.title : GAME.title}…`, "dim"))];
        },
    },
    {
        name: "game",
        help: "play fox parkour",
        run: () => {
            launch("game");
            return [say(t("good luck.", "dim"))];
        },
    },
    {
        name: "neofetch",
        help: "system info",
        run: () => {
            const info: Part[][] = [
                [t(`${USER}@${HOST}`, "acc")],
                [t("-".repeat(`${USER}@${HOST}`.length), "dim")],
                [t("OS      ", "acc"), "EndOS 1.0"],
                [t("Host    ", "acc"), HOST],
                [t("Shell   ", "acc"), "esh"],
                [t("Uptime  ", "acc"), fmtUptime()],
                [t("Screen  ", "acc"), `${window.innerWidth}x${window.innerHeight}`],
                [t("Windows ", "acc"), String(Object.keys(useWm.getState().wins).length)],
            ];
            return FOX.map((art, i) => say(t(art, "acc"), ...(info[i] ?? [])))
                .concat(info.slice(FOX.length).map((row) => say(" ".repeat(FOX[0].length), ...row)));
        },
    },
    {
        name: "whoami",
        help: "who are you",
        run: () => [say(USER)],
    },
    {
        name: "hostname",
        help: "who am i",
        run: () => [say(HOST)],
    },
    {
        name: "uname",
        help: "system name",
        run: (args) => [say(args.includes("-a") ? `EndOS ${HOST} 1.0 ${navigator.platform || "browser"}` : "EndOS")],
    },
    {
        name: "date",
        help: "current date",
        run: () => [say(new Date().toString())],
    },
    {
        name: "echo",
        help: "print text",
        run: (args) => [say(args.join(" "))],
    },
    {
        name: "history",
        help: "previous commands",
        run: (_args, ctx) =>
            [...ctx.history].reverse().map((entry, i) => say(t(String(i + 1).padStart(3), "dim"), `  ${entry}`)),
    },
    {
        name: "clear",
        help: "clear the screen",
        run: (_args, ctx) => {
            ctx.clear();
            return [];
        },
    },
    {
        name: "reboot",
        help: "replay the boot sequence",
        run: () => {
            sessionStorage.removeItem(BOOT_KEY);
            window.location.reload();
            return [say(t("rebooting…", "dim"))];
        },
    },
    {
        name: "exit",
        help: "close this terminal",
        run: () => {
            useWm.getState().close("terminal");
            return [];
        },
    },
    {
        name: "sudo",
        help: "nice try",
        run: () => [say(t(`${USER} is not in the sudoers file. this incident will be reported.`, "err"))],
    },
    {
        name: "rm",
        help: "nice try",
        run: (args) => args.some((a) => /^-.*r/.test(a) && args.includes("/"))
            ? [say(t("nice try.", "err"))]
            : err("rm: read-only file system. this is a website."),
    },
    ...["vim", "nano", "emacs"].map(
        (name): Command => ({
            name,
            help: "",
            run: () => [say(t(`${name}: no editor installed. this is a website.`, "dim"))],
        }),
    ),
];

// aliases that work but stay out of `help`
const aliases: Record<string, string> = { fetch: "neofetch", ll: "ls", "?": "help", parkour: "game" };

export const commandNames = commands.filter((c) => c.help).map((c) => c.name);

export const execute = async (input: string, ctx: Ctx): Promise<Line[]> => {
    const [rawName, ...args] = tokenize(input);
    if (!rawName) return [];

    const name = aliases[rawName.toLowerCase()] ?? rawName.toLowerCase();
    const command = commands.find((candidate) => candidate.name === name);

    if (!command) {
        const guess = commandNames
            .map((candidate) => ({ candidate, d: distance(name, candidate) }))
            .filter(({ d }) => d <= 2)
            .sort((a, b) => a.d - b.d)[0];

        return [
            say(t(`esh: command not found: ${rawName}`, "err")),
            say(
                t("try ", "dim"),
                { t: guess?.candidate ?? "help", c: "acc", run: guess?.candidate ?? "help" },
            ),
        ];
    }

    try {
        return await command.run(name === "ll" ? ["-l", ...args] : args, ctx);
    } catch (error) {
        return err(`${name}: ${error instanceof Error ? error.message : "failed"}`);
    }
};

export const complete = async (
    value: string,
    cwd: string,
): Promise<{ stem: string; options: string[] }> => {
    const hasSpace = /\s/.test(value);
    const lastSpace = value.search(/\S*$/);
    const stem = value.slice(0, lastSpace);
    const word = value.slice(lastSpace);

    if (!hasSpace) {
        return {
            stem,
            options: commandNames.filter((name) => name.startsWith(word.toLowerCase())),
        };
    }

    const command = tokenize(value)[0]?.toLowerCase();
    if (command === "open") {
        const names = [...APPS.map((a) => a.id), ...LINKS.map((l) => l.id), GAME.id];
        return { stem, options: names.filter((name) => name.startsWith(word.toLowerCase())) };
    }

    const slash = word.lastIndexOf("/");
    const dirPart = slash >= 0 ? word.slice(0, slash + 1) : "";
    const base = slash >= 0 ? word.slice(slash + 1) : word;
    const node = await lookup(resolvePath(dirPart || ".", cwd)).catch(() => null);
    if (!node?.dir) return { stem, options: [] };

    const entries = await node.list().catch(() => []);
    return {
        stem,
        options: entries
            .filter((entry) => entry.name.startsWith(base) && (base.startsWith(".") || !entry.name.startsWith(".")))
            .map((entry) => `${dirPart}${entry.name}${entry.dir ? "/" : ""}`),
    };
};

export { HOME };
