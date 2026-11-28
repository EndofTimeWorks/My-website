import { Gamepad2, Code2, Cpu, ShieldHalf } from "lucide-react";

const About = () => (
    <div className="os-doc">
        <p className="os-doc__kicker">~/about.md</p>
        <h1>End</h1>
        <p className="os-doc__sub">They/It/She &middot; programmer &amp; streamer</p>

        <ul className="os-doc__list">
            <li>
                <Code2 size={16} aria-hidden="true" />
                Programming &amp; development
            </li>
            <li>
                <Cpu size={16} aria-hidden="true" />
                Robotics &amp; hardware
            </li>
            <li>
                <ShieldHalf size={16} aria-hidden="true" />
                Cybersecurity
            </li>
            <li>
                <Gamepad2 size={16} aria-hidden="true" />
                Streams FiveM and other games on{" "}
                <a
                    href="https://twitch.tv/EndofTimeWorks"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Twitch
                </a>
            </li>
        </ul>

        <p className="os-doc__hint">
            tip: there&apos;s a real terminal on this machine. try{" "}
            <code>help</code>. the konami code still works too.
        </p>
    </div>
);

export default About;
