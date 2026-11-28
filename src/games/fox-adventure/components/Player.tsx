import useGameStore from "../state/gameStore";

export const Player = () => {
    const player = useGameStore((state) => state.player);
    const time = useGameStore((state) => state.time);

    const shielded = player.powerUps.some((u) => u.type === "SHIELD");
    const blinking = player.invincibleUntil > time && !shielded;

    return (
        <div
            className="fox-player"
            style={{ transform: `translate3d(${player.pos.x}px, ${player.pos.y}px, 0)` }}
        >
            {shielded && <span className="fox-player__shield" />}
            <svg
                className={`fox-player__sprite ${blinking ? "is-blinking" : ""}`}
                viewBox="0 0 40 40"
                width="40"
                height="40"
                style={{ transform: `scaleX(${player.facing})` }}
                shapeRendering="crispEdges"
                aria-hidden="true"
            >
                <polygon
                    points="3,3 15,11 25,11 37,3 35,23 20,37 5,23"
                    fill="#ff8c1a"
                    stroke="#000"
                    strokeWidth="2"
                />
                <polygon points="11,24 29,24 20,37" fill="#fff" stroke="#000" strokeWidth="1" />
                <rect x="11" y="16" width="5" height="5" fill="#000" />
                <rect x="24" y="16" width="5" height="5" fill="#000" />
                <rect x="18" y="31" width="4" height="3" fill="#000" />
            </svg>
            <span className="fox-player__hp">
                <span style={{ width: `${player.health}%` }} />
            </span>
        </div>
    );
};
