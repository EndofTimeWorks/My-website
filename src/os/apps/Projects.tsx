import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Star } from "lucide-react";
import { loadRepos, type Repo } from "../data";

const Projects = () => {
    const [repos, setRepos] = useState<Repo[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(() => {
        setRepos(null);
        setError(null);
        loadRepos().then(setRepos, (err: Error) => setError(err.message));
    }, []);

    useEffect(load, [load]);

    return (
        <div className="os-doc">
            <p className="os-doc__kicker">~/projects</p>

            {error && (
                <div className="os-note os-note--err" role="alert">
                    couldn&apos;t load repos: {error}
                    <button type="button" onClick={load}>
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
