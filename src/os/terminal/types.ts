export type Tone = "dim" | "acc" | "cy" | "ok" | "err" | "mag";

export type Part =
    | string
    | { t: string; c?: Tone; href?: string; run?: string };

export type Line = Part[];

export interface Ctx {
    cwd: string;
    setCwd: (path: string) => void;
    history: string[];
    clear: () => void;
}

export interface Command {
    name: string;
    help: string;
    run: (args: string[], ctx: Ctx) => Promise<Line[]> | Line[];
}
