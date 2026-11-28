import { useState } from "react";

export type Theme = "auto" | "light" | "dark";

const KEY = "endos-theme";
const ORDER: Theme[] = ["auto", "light", "dark"];

export const getTheme = (): Theme => {
    const saved = localStorage.getItem(KEY);
    return saved === "light" || saved === "dark" ? saved : "auto";
};

// "auto" removes the attribute so the system setting decides
export const applyTheme = (theme: Theme) => {
    if (theme === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
};

// current theme plus a function that steps auto -> light -> dark -> auto
export const useTheme = (): [Theme, () => void] => {
    const [theme, setTheme] = useState(getTheme);

    const cycle = () => {
        const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
        if (next === "auto") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, next);
        applyTheme(next);
        setTheme(next);
    };

    return [theme, cycle];
};
