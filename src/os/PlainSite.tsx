import { LINKS } from "./catalog";
import About from "./apps/About";
import Music from "./apps/Music";
import Projects from "./apps/Projects";
import { useTheme } from "./theme";

// The same content as the desktop apps, as an ordinary page: real headings,
// landmarks and links, no windows or terminal.
const PlainSite = () => {
    const [theme, cycleTheme] = useTheme();

    return (
    <div className="os-root os-plain">
        <header>
            <h1>endoftime.works</h1>
            <nav aria-label="sections">
                <a href="#about">About</a>
                <a href="#projects">Projects</a>
                <a href="#music">Music</a>
                <a href="#elsewhere">Elsewhere</a>
                <a href="/?view=desktop">Desktop view</a>
                <button type="button" onClick={cycleTheme}>
                    Theme: {theme}
                </button>
            </nav>
        </header>

        <main>
            <section id="about" aria-label="About">
                <About />
            </section>

            <section id="projects" aria-labelledby="plain-projects">
                <h2 id="plain-projects">Projects</h2>
                <Projects />
            </section>

            <section id="music" aria-labelledby="plain-music">
                <h2 id="plain-music">Music</h2>
                <Music />
            </section>

            <section id="elsewhere" aria-labelledby="plain-elsewhere">
                <h2 id="plain-elsewhere">Elsewhere</h2>
                <ul>
                    {LINKS.map((link) => (
                        <li key={link.id}>
                            <a
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {link.title}
                                <span className="os-sr"> (opens in a new tab)</span>
                            </a>
                            : {link.blurb}
                        </li>
                    ))}
                </ul>
            </section>
        </main>
    </div>
    );
};

export default PlainSite;
