import { useEffect, useState } from "react";
import { Disc3 } from "lucide-react";
import { loadTrack, type Track } from "../data";

const PLAYLIST =
    "https://open.spotify.com/embed/playlist/58ggvvTcs95yhcSeSxLGks";

const ago = (date: Date) => {
    const mins = Math.round((Date.now() - date.getTime()) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (mins < 60 * 24) return `${Math.round(mins / 60)}h ago`;
    return `${Math.round(mins / 60 / 24)}d ago`;
};

const Music = () => {
    const [track, setTrack] = useState<Track | null | undefined>(undefined);
    const [error, setError] = useState<string | null>(null);
    const [playlist, setPlaylist] = useState(false);

    useEffect(() => {
        let alive = true;

        const poll = () =>
            loadTrack().then(
                (next) => {
                    if (!alive) return;
                    setTrack(next);
                    setError(null);
                },
                (err: Error) => alive && setError(err.message),
            );

        poll();
        const timer = window.setInterval(poll, 30_000);
        return () => {
            alive = false;
            window.clearInterval(timer);
        };
    }, []);

    return (
        <div className="os-doc">
            <p className="os-doc__kicker">~/music.now</p>

            {error && <p className="os-note os-note--err">{error}</p>}
            {track === undefined && !error && (
                <p className="os-dim">tuning in…</p>
            )}
            {track === null && <p className="os-dim">nothing scrobbled yet.</p>}

            {track && (
                <div className="os-track">
                    {track.image ? (
                        <img src={track.image} alt="" width={96} height={96} />
                    ) : (
                        <div className="os-track__art" aria-hidden="true">
                            <Disc3 size={36} />
                        </div>
                    )}
                    <div>
                        <p className={`os-track__state ${track.nowPlaying ? "is-live" : ""}`}>
                            {track.nowPlaying
                                ? "now playing"
                                : `last played${track.playedAt ? ` · ${ago(track.playedAt)}` : ""}`}
                        </p>
                        <p className="os-track__name">{track.name}</p>
                        <p className="os-dim">{track.artist}</p>
                    </div>
                </div>
            )}

            {playlist ? (
                <iframe
                    title="Spotify playlist"
                    src={PLAYLIST}
                    width="100%"
                    height="352"
                    loading="lazy"
                    allow="encrypted-media"
                    className="os-embed"
                />
            ) : (
                <button
                    type="button"
                    className="os-btn"
                    onClick={() => setPlaylist(true)}
                >
                    load playlist (spotify)
                </button>
            )}
        </div>
    );
};

export default Music;
