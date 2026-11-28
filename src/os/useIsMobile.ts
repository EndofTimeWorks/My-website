import { useSyncExternalStore } from "react";

const MOBILE_QUERY = "(max-width: 720px)";

const subscribe = (notify: () => void) => {
    const query = window.matchMedia(MOBILE_QUERY);
    query.addEventListener("change", notify);
    return () => query.removeEventListener("change", notify);
};

export const useIsMobile = () =>
    useSyncExternalStore(
        subscribe,
        () => window.matchMedia(MOBILE_QUERY).matches,
        () => false,
    );
