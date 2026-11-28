import type { ReactNode } from "react";
import { APPS, type AppMeta } from "./catalog";
import About from "./apps/About";
import Music from "./apps/Music";
import Projects from "./apps/Projects";
import Terminal from "./apps/Terminal";

export interface AppDef extends AppMeta {
    render: () => ReactNode;
}

const renderers: Record<AppMeta["id"], () => ReactNode> = {
    terminal: () => <Terminal />,
    about: () => <About />,
    projects: () => <Projects />,
    music: () => <Music />,
};

export const APP_DEFS: AppDef[] = APPS.map((app) => ({
    ...app,
    render: renderers[app.id],
}));
