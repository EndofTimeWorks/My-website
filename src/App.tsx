import { useCallback, useState } from "react";
import Boot from "@/os/Boot";
import Desktop from "@/os/Desktop";
import { BOOT_KEY } from "@/os/terminal/commands";

const shouldBoot = () =>
    sessionStorage.getItem(BOOT_KEY) !== "true" &&
    new URLSearchParams(window.location.search).get("skipBoot") !== "true" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const App = () => {
    const [booting, setBooting] = useState(shouldBoot);

    const onBooted = useCallback(() => {
        sessionStorage.setItem(BOOT_KEY, "true");
        setBooting(false);
    }, []);

    return (
        <>
            <Desktop />
            {booting && <Boot onDone={onBooted} />}
        </>
    );
};

export default App;
