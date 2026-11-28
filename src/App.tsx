import { useCallback, useState } from "react";
import Boot from "@/os/Boot";
import Desktop from "@/os/Desktop";
import PlainSite from "@/os/PlainSite";
import { BOOT_KEY } from "@/os/terminal/commands";

const VIEW_KEY = "endos-view";

// ?view=plain|desktop picks the view and is remembered for next time.
const initialView = (): "desktop" | "plain" => {
    const asked = new URLSearchParams(window.location.search).get("view");
    if (asked === "plain" || asked === "desktop") {
        localStorage.setItem(VIEW_KEY, asked);
        return asked;
    }
    return localStorage.getItem(VIEW_KEY) === "plain" ? "plain" : "desktop";
};

const shouldBoot = () =>
    sessionStorage.getItem(BOOT_KEY) !== "true" &&
    new URLSearchParams(window.location.search).get("skipBoot") !== "true" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const App = () => {
    const [view] = useState(initialView);
    const [booting, setBooting] = useState(
        () => view === "desktop" && shouldBoot(),
    );

    const onBooted = useCallback(() => {
        sessionStorage.setItem(BOOT_KEY, "true");
        setBooting(false);
    }, []);

    if (view === "plain") return <PlainSite />;

    return (
        <>
            <Desktop />
            {booting && <Boot onDone={onBooted} />}
        </>
    );
};

export default App;
