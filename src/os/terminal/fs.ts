import { loadPosts, loadRepos, loadTrack } from "../data";
import { LINKS } from "../catalog";

export const HOME = "/home/end";

export interface Entry {
    name: string;
    dir: boolean;
}

export type FsNode =
    | { dir: true; list: () => Promise<Entry[]> }
    | { dir: false; read: () => Promise<string> };

export const resolvePath = (input: string, cwd: string): string => {
    let path = input.trim() || "~";
    if (path === "~") path = HOME;
    else if (path.startsWith("~/")) path = HOME + path.slice(1);
    if (!path.startsWith("/")) path = `${cwd}/${path}`;

    const out: string[] = [];
    for (const segment of path.split("/")) {
        if (!segment || segment === ".") continue;
        if (segment === "..") out.pop();
        else out.push(segment);
    }
    return `/${out.join("/")}`;
};

export const prettyPath = (abs: string) =>
    abs === HOME
        ? "~"
        : abs.startsWith(`${HOME}/`)
          ? `~${abs.slice(HOME.length)}`
          : abs;

const staticFiles: Record<string, string | undefined> = {
    [`${HOME}/about.md`]: [
        "# End",
        "they/it/she. programmer & streamer.",
        "",
        "- programming & development",
        "- robotics & hardware",
        "- cybersecurity",
        "- streams FiveM and other games on twitch",
    ].join("\n"),
    [`${HOME}/links.txt`]: LINKS.map(
        (link) => `${link.id.padEnd(8)} ${link.href}`,
    ).join("\n"),
    [`${HOME}/.bashrc`]: [
        "# you found the dotfile. congrats.",
        'alias please="sudo"   # does not help',
        'export PS1="guest@endoftime.works"',
    ].join("\n"),
    "/etc/os-release": [
        'NAME="EndOS"',
        'VERSION="1.0"',
        'HOME_URL="https://endoftime.works"',
    ].join("\n"),
};

const dir = (name: string): Entry => ({ name, dir: true });
const file = (name: string): Entry => ({ name, dir: false });

const namesIn = (prefix: string) =>
    Object.keys(staticFiles)
        .filter(
            (path) =>
                path.startsWith(`${prefix}/`) &&
                !path.slice(prefix.length + 1).includes("/"),
        )
        .map((path) => file(path.slice(prefix.length + 1)));

const staticDirs: Record<string, (() => Promise<Entry[]>) | undefined> = {
    "/": async () => [dir("home"), dir("etc")],
    "/home": async () => [dir("end")],
    "/etc": async () => namesIn("/etc"),
    [HOME]: async () => [
        ...namesIn(HOME),
        file("music.now"),
        dir("projects"),
        dir("blog"),
    ],
    [`${HOME}/projects`]: async () =>
        (await loadRepos()).map((repo) => file(repo.name)),
    [`${HOME}/blog`]: async () =>
        (await loadPosts()).map((post) => file(`${post.slug}.md`)),
};

export const lookup = async (abs: string): Promise<FsNode | null> => {
    const list = staticDirs[abs];
    if (list) return { dir: true, list };

    const text = staticFiles[abs];
    if (text !== undefined) return { dir: false, read: async () => text };

    if (abs === `${HOME}/music.now`) {
        return {
            dir: false,
            read: async () => {
                const track = await loadTrack();
                if (!track) return "silence.";
                return `${track.nowPlaying ? "now playing" : "last played"}: ${track.name} - ${track.artist}`;
            },
        };
    }

    const [, home, end, section, leaf, extra] = abs.split("/");
    if (home !== "home" || end !== "end" || !leaf || extra) return null;

    if (section === "projects") {
        const repo = (await loadRepos()).find((item) => item.name === leaf);
        if (!repo) return null;
        return {
            dir: false,
            read: async () =>
                [
                    repo.name,
                    repo.description ?? "no description.",
                    repo.language ? `language: ${repo.language}` : "",
                    repo.html_url,
                ]
                    .filter(Boolean)
                    .join("\n"),
        };
    }

    if (section === "blog") {
        const post = (await loadPosts()).find(
            (item) => `${item.slug}.md` === leaf,
        );
        if (!post) return null;
        return {
            dir: false,
            read: async () =>
                [post.title, post.pubDate, "", post.description, "", post.url].join("\n"),
        };
    }

    return null;
};
