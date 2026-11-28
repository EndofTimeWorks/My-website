import { score, type Fox, type Platform, type World } from "./sim";

const SKY = "#008080";
const CLOUD = "#5fb5b5";
const FONT = 'ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace';

const cameraX = (w: World) => w.fox.x - w.W * 0.28;

const drawClouds = (ctx: CanvasRenderingContext2D, w: World, cam: number) => {
    ctx.fillStyle = CLOUD;
    const span = w.W + 420;
    for (let i = 0; i < 8; i++) {
        const x = (((i * 310 - cam * 0.18) % span) + span) % span - 210;
        const y = 40 + ((i * 97) % Math.max(w.H * 0.35, 80));
        ctx.fillRect(x, y, 90, 18);
        ctx.fillRect(x + 14, y - 12, 54, 14);
        ctx.fillRect(x + 70, y + 6, 40, 12);
    }
};

const drawPlatform = (ctx: CanvasRenderingContext2D, p: Platform, cam: number) => {
    const x = Math.round(p.x - cam);
    const y = Math.round(p.y);
    const h = 46;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(x + 5, y + 5, p.w, h);

    ctx.fillStyle = "#000";
    ctx.fillRect(x - 1, y - 1, p.w + 2, h + 2);
    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(x, y, p.w, h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, p.w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillStyle = "#808080";
    ctx.fillRect(x, y + h - 1, p.w, 1);
    ctx.fillRect(x + p.w - 1, y, 1, h);

    const grad = ctx.createLinearGradient(x, 0, x + p.w, 0);
    grad.addColorStop(0, "#000080");
    grad.addColorStop(1, "#1084d0");
    ctx.fillStyle = grad;
    ctx.fillRect(x + 3, y + 3, p.w - 6, 14);

    ctx.fillStyle = "#fff";
    ctx.font = `bold 10px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.fillText(p.title, x + 7, y + 10, p.w - 34);

    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(x + p.w - 19, y + 5, 12, 10);
    ctx.fillStyle = "#000";
    ctx.fillRect(x + p.w - 16, y + 8, 6, 1);
    ctx.fillRect(x + p.w - 14, y + 7, 2, 6);

    // a little cursor of body text so it reads as a window
    ctx.fillStyle = "#808080";
    ctx.fillRect(x + 8, y + 26, Math.min(p.w * 0.5, 120), 3);
    ctx.fillRect(x + 8, y + 33, Math.min(p.w * 0.3, 70), 3);
};

const star = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r : r * 0.45;
        ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffff55";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000";
    ctx.stroke();
};

const drawFox = (ctx: CanvasRenderingContext2D, f: Fox, cam: number, t: number) => {
    const sx = Math.round(f.x - cam);
    const sy = Math.round(f.y);
    const run = f.onGround ? Math.sin(t * 22) : 0;
    const sqY = 1 - f.squash * 0.32 + f.stretch * 0.22;
    const sqX = 1 + f.squash * 0.28 - f.stretch * 0.16;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sqX, sqY);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000";

    // tail (wags)
    ctx.save();
    ctx.translate(-12, -12);
    ctx.rotate(Math.sin(t * 12) * 0.35 - 0.5);
    ctx.fillStyle = "#ff8c1a";
    ctx.beginPath();
    ctx.ellipse(-8, 0, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(-15, 0, 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // feet
    ctx.fillStyle = "#6b3a00";
    ctx.fillRect(-9 + run * 3, -4, 7, 4);
    ctx.fillRect(3 - run * 3, -4, 7, 4);

    // ears
    for (const side of [-1, 1]) {
        ctx.fillStyle = "#ff8c1a";
        ctx.beginPath();
        ctx.moveTo(side * 5, -29);
        ctx.lineTo(side * 15, -45 - (f.vy < 0 ? 3 : 0));
        ctx.lineTo(side * 17, -27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffb3c1";
        ctx.beginPath();
        ctx.moveTo(side * 8, -31);
        ctx.lineTo(side * 14, -40);
        ctx.lineTo(side * 15, -30);
        ctx.closePath();
        ctx.fill();
    }

    // round head/body
    ctx.fillStyle = "#ff8c1a";
    ctx.beginPath();
    ctx.ellipse(0, -18, 17, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // white cheeks
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(0, -12, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // eyes (blink every few seconds)
    const blink = t % 3.2 < 0.12;
    ctx.fillStyle = "#000";
    ctx.fillRect(-8, -22, 4, blink ? 1 : 5);
    ctx.fillRect(4, -22, 4, blink ? 1 : 5);
    // eye shine
    if (!blink) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(-7, -22, 1, 1);
        ctx.fillRect(5, -22, 1, 1);
    }

    // nose + blush
    ctx.fillStyle = "#000";
    ctx.fillRect(-2, -16, 4, 3);
    ctx.fillStyle = "#ff7a9c";
    ctx.fillRect(-13, -16, 4, 3);
    ctx.fillRect(9, -16, 4, 3);

    ctx.restore();
};

const panel = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillStyle = "#808080";
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x + w - 1, y, 1, h);
};

export const draw = (ctx: CanvasRenderingContext2D, w: World, best: number) => {
    const cam = cameraX(w);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = SKY;
    ctx.fillRect(0, 0, w.W, w.H);
    drawClouds(ctx, w, cam);

    for (const p of w.platforms) {
        if (p.x - cam > w.W + 10 || p.x + p.w - cam < -10) continue;
        drawPlatform(ctx, p, cam);
    }

    for (const s of w.stars) {
        if (s.taken) continue;
        const x = s.x - cam;
        if (x < -20 || x > w.W + 20) continue;
        star(ctx, Math.round(x), Math.round(s.y + Math.sin(w.t * 4 + s.x) * 3), 9);
    }

    drawFox(ctx, w.fox, cam, w.t);

    for (const p of w.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - cam), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (const t of w.texts) {
        ctx.globalAlpha = Math.min(1, t.life * 2);
        ctx.fillStyle = "#000";
        ctx.fillText(t.text, Math.round(t.x - cam) + 1, Math.round(t.y) + 1);
        ctx.fillStyle = "#fff";
        ctx.fillText(t.text, Math.round(t.x - cam), Math.round(t.y));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";

    // HUD
    const s = score(w);
    panel(ctx, 12, 12, 168, 42);
    ctx.fillStyle = "#000";
    ctx.font = `bold 16px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.fillText(`${s}`, 22, 27);
    star(ctx, 110, 27, 7);
    ctx.fillStyle = "#000";
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`${w.starsTaken}`, 122, 28);
    ctx.fillStyle = "#555";
    ctx.fillText(`best ${Math.max(best, s)}`, 22, 44);
};
