import { useEffect, useRef, useState } from "react";

const LINES: [string, string?][] = [
    ["EndOS 1.0", "endoftime.works"],
    ["[  ok  ] mounting /home/end"],
    ["[  ok  ] starting esh"],
    ["[  ok  ] loading fox.sys"],
    ["[  ok  ] network: browser"],
    ["guest logged in on tty1"],
];

const STEP_MS = 260;

const Boot = ({ onDone }: { onDone: () => void }) => {
    const [shown, setShown] = useState(1);
    const [leaving, setLeaving] = useState(false);
    const finished = useRef(false);

    useEffect(() => {
        const finish = () => {
            if (finished.current) return;
            finished.current = true;
            setLeaving(true);
            window.setTimeout(onDone, 400);
        };

        const timers = LINES.slice(1).map((_, i) =>
            window.setTimeout(() => setShown(i + 2), (i + 1) * STEP_MS),
        );
        timers.push(window.setTimeout(finish, LINES.length * STEP_MS + 500));

        window.addEventListener("keydown", finish);
        window.addEventListener("pointerdown", finish);
        return () => {
            timers.forEach(window.clearTimeout);
            window.removeEventListener("keydown", finish);
            window.removeEventListener("pointerdown", finish);
        };
    }, [onDone]);

    return (
        <div
            className={`os-boot ${leaving ? "is-leaving" : ""}`}
            role="status"
        >
            <span className="os-sr">EndOS is starting</span>
            <div aria-hidden="true">
                {LINES.slice(0, shown).map(([text, tail]) => (
                    <p key={text}>
                        {text}
                        {tail && <span className="dim">{`  ${tail}`}</span>}
                    </p>
                ))}
                <p className="os-boot__skip">press any key to skip</p>
            </div>
        </div>
    );
};

export default Boot;
