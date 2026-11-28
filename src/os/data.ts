import { getApiUrl, getGithubUsername, shouldUseLocalApi } from "@/utils/api";

export interface Repo {
    id: number;
    name: string;
    html_url: string;
    description: string | null;
    language: string | null;
    stargazers_count?: number;
    pushed_at?: string;
    fork?: boolean;
}

export interface Track {
    name: string;
    artist: string;
    album: string;
    image: string | null;
    nowPlaying: boolean;
    playedAt: Date | null;
}

export interface Post {
    slug: string;
    title: string;
    description: string;
    pubDate: string;
    url: string;
}

export const BLOG_ORIGIN = "https://blog.endoftime.works";

const CACHE_MS = 10 * 60 * 1000;

const readCache = <T>(key: string): T | null => {
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        const { t, data } = JSON.parse(raw) as { t: number; data: T };
        return Date.now() - t < CACHE_MS ? data : null;
    } catch {
        return null;
    }
};

const writeCache = (key: string, data: unknown) => {
    try {
        sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data }));
    } catch {
        // storage can be full or disabled; caching is only an optimisation
    }
};

// One in-flight request per resource, shared by every window and the terminal.
const inflight = new Map<string, Promise<unknown>>();

const once = <T>(key: string, load: () => Promise<T>): Promise<T> => {
    const cached = readCache<T>(key);
    if (cached) return Promise.resolve(cached);

    const running = inflight.get(key) as Promise<T> | undefined;
    if (running) return running;

    const request = load()
        .then((data) => {
            writeCache(key, data);
            return data;
        })
        .finally(() => inflight.delete(key));

    inflight.set(key, request);
    return request;
};

const pickRepo = (raw: Record<string, unknown>): Repo | null => {
    if (
        typeof raw.id !== "number" ||
        typeof raw.name !== "string" ||
        typeof raw.html_url !== "string"
    ) {
        return null;
    }

    return {
        id: raw.id,
        name: raw.name,
        html_url: raw.html_url,
        description:
            typeof raw.description === "string" ? raw.description : null,
        language: typeof raw.language === "string" ? raw.language : null,
        stargazers_count:
            typeof raw.stargazers_count === "number"
                ? raw.stargazers_count
                : undefined,
        pushed_at: typeof raw.pushed_at === "string" ? raw.pushed_at : undefined,
        fork: raw.fork === true,
    };
};

// A single request. The old loader made 1 + one-per-repo requests against
// GitHub's 60/hour anonymous limit.
export const loadRepos = () =>
    once<Repo[]>("endos:repos", async () => {
        const url = shouldUseLocalApi
            ? getApiUrl("/api/github-repos")
            : `https://api.github.com/users/${encodeURIComponent(
                  getGithubUsername(),
              )}/repos?sort=pushed&per_page=30`;

        const response = await fetch(url, {
            headers: { Accept: "application/vnd.github+json" },
        });

        if (!response.ok) {
            throw new Error(
                response.status === 403
                    ? "github rate limit hit, try again later"
                    : `github returned ${response.status}`,
            );
        }

        const body: unknown = await response.json();
        if (!Array.isArray(body)) throw new Error("unexpected github response");

        return body
            .map((item) => pickRepo(item as Record<string, unknown>))
            .filter((repo): repo is Repo => repo !== null && !repo.fork);
    });

interface LastFmImage {
    "#text"?: string;
    size?: string;
}

interface LastFmTrack {
    name?: string;
    artist?: { "#text"?: string };
    album?: { "#text"?: string };
    image?: LastFmImage[];
    date?: { uts?: string };
    "@attr"?: { nowplaying?: string };
}

const safeImage = (images: LastFmImage[] | undefined): string | null => {
    const sized =
        images?.find((img) => img.size === "extralarge") ??
        images?.find((img) => img.size === "large") ??
        images?.[images.length - 1];
    const url = sized?.["#text"];
    // Only ever hand an https URL to <img src>.
    return url && url.startsWith("https://") ? url : null;
};

// Production is a static nginx site with no API, so by default this calls
// Last.fm straight from the browser with the VITE_ key (read-only public data).
// If VITE_API_BASE_URL / VITE_USE_LOCAL_API is set it goes through that API.
const lastFmUrl = () => {
    const key = import.meta.env.VITE_LASTFM_API_KEY;
    const user = import.meta.env.VITE_LASTFM_USERNAME;
    if (!key || !user) return null;

    return `https://ws.audioscrobbler.com/2.0/?${new URLSearchParams({
        method: "user.getrecenttracks",
        user,
        api_key: key,
        format: "json",
        limit: "1",
    })}`;
};

export const loadTrack = async (): Promise<Track | null> => {
    const url = shouldUseLocalApi
        ? getApiUrl("/api/lastfm/current-track")
        : lastFmUrl();

    if (!url) {
        throw new Error(
            "last.fm isn't configured (VITE_LASTFM_API_KEY / VITE_LASTFM_USERNAME)",
        );
    }

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            response.status === 503
                ? "last.fm is not configured on the server"
                : `music api returned ${response.status}`,
        );
    }

    const body = (await response.json()) as {
        recenttracks?: { track?: LastFmTrack | LastFmTrack[] };
    };
    const raw = body.recenttracks?.track;
    const first = Array.isArray(raw) ? raw[0] : raw;
    if (!first?.name) return null;

    const uts = Number(first.date?.uts);

    return {
        name: first.name,
        artist: first.artist?.["#text"] ?? "unknown artist",
        album: first.album?.["#text"] ?? "",
        image: safeImage(first.image),
        nowPlaying: first["@attr"]?.nowplaying === "true",
        playedAt: Number.isFinite(uts) && uts > 0 ? new Date(uts * 1000) : null,
    };
};

export const loadPosts = () =>
    once<Post[]>("endos:posts", async () => {
        const response = await fetch(`${BLOG_ORIGIN}/posts.json`);
        if (!response.ok) throw new Error(`blog returned ${response.status}`);

        const body: unknown = await response.json();
        if (!Array.isArray(body)) throw new Error("unexpected blog response");

        return body.filter(
            (post): post is Post =>
                typeof post?.slug === "string" &&
                typeof post?.title === "string" &&
                typeof post?.url === "string" &&
                post.url.startsWith(`${BLOG_ORIGIN}/`),
        );
    });
