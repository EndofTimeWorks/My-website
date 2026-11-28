import { useEffect, useState } from "react";
import { RefreshCw, Star } from "lucide-react";
import { loadRepos, type Repo } from "../data";

const Projects = () => {
    const [repos, setRepos] = useState<Repo[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let alive = true;
        loadRepos().then(
            (next) => alive && setRepos(next),
            (err: Error) => alive && setError(err.message),
        );
        return () => {
            alive = false;
        };
    }, [attempt]);

    const retry = () => {
        setRepos(null);
        setError(null);
        setAttempt((n) => n + 1);
    };

    return (
        <div className="os-doc">
            <p className="os-doc__kicker">~/projects</p>

            {error && (
                <div className="os-note os-note--err" role="alert">
                    couldn&apos;t load repos: {error}
                    <button type="button" onClick={retry}>
                        <RefreshCw size={13} /> retry
                    </button>
                </div>
            )}

            {!repos && !error && <p className="os-dim">listing repos…</p>}

            {repos?.length === 0 && <p className="os-dim">nothing public yet.</p>}

            <ul className="os-repos">
                {repos?.map((repo) => (
                    <li key={repo.id}>
                        <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {repo.name}
                        </a>
                        <p>{repo.description ?? "no description."}</p>
                        <span className="os-repos__meta">
                            {repo.language && <b>{repo.language}</b>}
                            {!!repo.stargazers_count && (
                                <span>
                                    <Star size={12} aria-hidden="true" />{" "}
                                    {repo.stargazers_count}
                                </span>
                            )}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default Projects;
