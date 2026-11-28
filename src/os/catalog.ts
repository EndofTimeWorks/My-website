import {
    BookOpen,
    FolderGit2,
    Gamepad2,
    Heart,
    Monitor,
    Music2,
    Terminal as TerminalIcon,
    TvMinimalPlay,
    User,
    type LucideIcon,
} from "lucide-react";
import type { AppId } from "./wm";

export interface AppMeta {
    id: AppId;
    title: string;
    icon: LucideIcon;
    size: { w: number; h: number };
    blurb: string;
}

export interface LinkMeta {
    id: string;
    title: string;
    icon: LucideIcon;
    href: string;
    blurb: string;
}

export const APPS: AppMeta[] = [
    {
        id: "terminal",
        title: "terminal",
        icon: TerminalIcon,
        size: { w: 720, h: 460 },
        blurb: "a real-ish shell",
    },
    {
        id: "about",
        title: "about.md",
        icon: User,
        size: { w: 520, h: 420 },
        blurb: "who is end",
    },
    {
        id: "projects",
        title: "projects",
        icon: FolderGit2,
        size: { w: 640, h: 500 },
        blurb: "public repos",
    },
    {
        id: "music",
        title: "music",
        icon: Music2,
        size: { w: 480, h: 460 },
        blurb: "what's playing",
    },
];

export const LINKS: LinkMeta[] = [
    {
        id: "blog",
        title: "blog",
        icon: BookOpen,
        href: "https://blog.endoftime.works",
        blurb: "writing, bugs, rambles",
    },
    {
        id: "twitch",
        title: "twitch",
        icon: TvMinimalPlay,
        href: "https://twitch.tv/EndofTimeWorks",
        blurb: "live streams",
    },
    {
        id: "vnc",
        title: "novnc",
        icon: Monitor,
        href: "https://vnc.endoftime.works",
        blurb: "remote desktop",
    },
    {
        id: "sponsor",
        title: "sponsor",
        icon: Heart,
        href: "https://github.com/sponsors/EndofTimeWorks",
        blurb: "keep the lights on",
    },
];

export const GAME = {
    id: "game",
    title: "fox adventure",
    icon: Gamepad2,
    blurb: "also: ↑↑↓↓←→←→ b a",
} as const;
