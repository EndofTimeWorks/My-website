import {
    Component,
    useRef,
    useSyncExternalStore,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from "react";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";
import type { AppDef } from "./apps";
import { MIN_H, MIN_W, TASKBAR_H, useWm, type Rect } from "./wm";

const MOBILE_QUERY = "(max-width: 720px)";

const subscribeMobile = (notify: () => void) => {
    const query = window.matchMedia(MOBILE_QUERY);
    query.addEventListener("change", notify);
    return () => query.removeEventListener("change", notify);
};

export const useIsMobile = () =>
    useSyncExternalStore(
        subscribeMobile,
        () => window.matchMedia(MOBILE_QUERY).matches,
        () => false,
    );

class AppBoundary extends Component<
    { children: ReactNode },
    { failed: boolean }
> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error) {
        console.error("app crashed:", error);
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div className="os-crash">
                <p>segfault (core dumped)</p>
                <button
                    type="button"
                    onClick={() => this.setState({ failed: false })}
                >
                    restart app
                </button>
            </div>
        );
    }
}

type Drag =
    | { kind: "move"; dx: number; dy: number }
    | { kind: "resize"; edge: "e" | "s" | "se"; start: Rect; px: number; py: number };

const Window = ({ app }: { app: AppDef }) => {
    const win = useWm((state) => state.wins[app.id]);
    const focused = useWm((state) => state.focused === app.id);
    const { focus, close, minimize, toggleMaximize, setRect } = useWm.getState();
    const mobile = useIsMobile();
    const drag = useRef<Drag | null>(null);

    if (!win) return null;

    const free = !win.maximized && !mobile;

    const begin = (event: ReactPointerEvent<HTMLElement>, next: Drag) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = next;
    };

    const onTitleDown = (event: ReactPointerEvent<HTMLElement>) => {
        if (event.button !== 0 || !free) return;
        if ((event.target as HTMLElement).closest("button")) return;
        begin(event, {
            kind: "move",
            dx: event.clientX - win.x,
            dy: event.clientY - win.y,
        });
    };

    const onEdgeDown =
        (edge: "e" | "s" | "se") => (event: ReactPointerEvent<HTMLElement>) => {
            if (event.button !== 0 || !free) return;
            event.stopPropagation();
            focus(app.id);
            begin(event, {
                kind: "resize",
                edge,
                start: { x: win.x, y: win.y, w: win.w, h: win.h },
                px: event.clientX,
                py: event.clientY,
            });
        };

    const onMove = (event: ReactPointerEvent<HTMLElement>) => {
        const current = drag.current;
        if (!current) return;

        if (current.kind === "move") {
            setRect(app.id, {
                x: event.clientX - current.dx,
                y: event.clientY - current.dy,
                w: win.w,
                h: win.h,
            });
            return;
        }

        const dw = event.clientX - current.px;
        const dh = event.clientY - current.py;
        setRect(app.id, {
            x: current.start.x,
            y: current.start.y,
            w: current.edge === "s" ? current.start.w : current.start.w + dw,
            h: current.edge === "e" ? current.start.h : current.start.h + dh,
        });
    };

    const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
        if (!drag.current) return;
        drag.current = null;
        event.currentTarget.releasePointerCapture(event.pointerId);
    };

    const style =
        win.maximized || mobile
            ? {
                  left: 0,
                  top: 0,
                  width: "100%",
                  height: `calc(100% - ${TASKBAR_H}px)`,
                  zIndex: 10 + win.z,
              }
            : {
                  left: win.x,
                  top: win.y,
                  width: Math.max(win.w, MIN_W),
                  height: Math.max(win.h, MIN_H),
                  zIndex: 10 + win.z,
              };

    const Icon = app.icon;

    return (
        <section
            className={`os-win ${focused ? "is-focused" : ""} ${
                win.minimized ? "is-minimized" : ""
            }`}
            style={style}
            role="dialog"
            aria-label={app.title}
            aria-hidden={win.minimized}
            onPointerDownCapture={() => focus(app.id)}
        >
            <header
                className="os-win__bar"
                onPointerDown={onTitleDown}
                onPointerMove={onMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onDoubleClick={() => !mobile && toggleMaximize(app.id)}
            >
                <span className="os-win__title">
                    <Icon size={14} aria-hidden="true" />
                    {app.title}
                </span>
                <span className="os-win__btns">
                    <button
                        type="button"
                        aria-label={`minimize ${app.title}`}
                        onClick={() => minimize(app.id)}
                    >
                        <Minus size={14} />
                    </button>
                    {!mobile && (
                        <button
                            type="button"
                            aria-label={`${win.maximized ? "restore" : "maximize"} ${app.title}`}
                            onClick={() => toggleMaximize(app.id)}
                        >
                            {win.maximized ? (
                                <Minimize2 size={13} />
                            ) : (
                                <Maximize2 size={13} />
                            )}
                        </button>
                    )}
                    <button
                        type="button"
                        className="is-close"
                        aria-label={`close ${app.title}`}
                        onClick={() => close(app.id)}
                    >
                        <X size={14} />
                    </button>
                </span>
            </header>

            <div className="os-win__body">
                <AppBoundary>{app.render()}</AppBoundary>
            </div>

            {free && (
                <>
                    <div
                        className="os-win__edge os-win__edge--e"
                        onPointerDown={onEdgeDown("e")}
                        onPointerMove={onMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                    />
                    <div
                        className="os-win__edge os-win__edge--s"
                        onPointerDown={onEdgeDown("s")}
                        onPointerMove={onMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                    />
                    <div
                        className="os-win__edge os-win__edge--se"
                        onPointerDown={onEdgeDown("se")}
                        onPointerMove={onMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                    />
                </>
            )}
        </section>
    );
};

export default Window;
