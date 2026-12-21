import { useEffect, useRef, useState, useCallback } from "react";
import { LuckyDrawParticipant } from "@/types";
import { calculateFrame } from "@/lib/lucky-draw/engine";
import { RaceFrame } from "@/lib/lucky-draw/types";
import raceData from "@/assets/race-60.json";

// Canvas requires a concrete CSS font shorthand, including a fallback family.
function fitFont(ctx: CanvasRenderingContext2D, text: string, size: number, width: number) {
  ctx.font = `bold ${size}px Arial, sans-serif`;
  const measured = ctx.measureText(text).width;
  if (measured > width) {
    ctx.font = `bold ${Math.max(16, Math.floor(size * width / measured))}px Arial, sans-serif`;
  }
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
               radius: number, fill: string, edge: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

interface Assets {
  track: HTMLImageElement;
  male: HTMLImageElement;
  female: HTMLImageElement;
  contract: HTMLImageElement;
  win: HTMLImageElement;
}

export function LuckyDrawAnimation({
  runners: participants,
  winnerId,
  prizeName,
  onComplete,
  startedAt,
}: {
  runners: LuckyDrawParticipant[];
  winnerId: string;
  prizeName: string;
  onComplete: () => void;
  startedAt?: number; // Server timestamp (ms)
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<Assets | null>(null);
  const requestRef = useRef<number>(0);
  const [ready, setReady] = useState(false);
  const startTimeRef = useRef<number>(0);
  const lastPhaseRef = useRef<string>("");

  const loadAssets = useCallback(async () => {
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = reject;
      });

    try {
      const [track, male, female, contract, win] = await Promise.all([
        loadImg("/games/lucky-draw/track.png"),
        loadImg("/games/lucky-draw/runner.png"),
        loadImg("/games/lucky-draw/female.png"),
        loadImg("/games/lucky-draw/contract.png"),
        loadImg("/games/lucky-draw/win.png"),
      ]);
      assetsRef.current = { track, male, female, contract, win };
      
      // Wait for fonts
      await document.fonts.ready;
      
      setReady(true);
    } catch (err) {
      console.error("Failed to load assets", err);
      // Retry in 2s
      setTimeout(loadAssets, 2000);
    }
  }, []);

  useEffect(() => {
    loadAssets();
    
    // Create static buffer for background & lines
    if (!bufferCanvasRef.current) {
      bufferCanvasRef.current = document.createElement("canvas");
      bufferCanvasRef.current.width = 1280;
      bufferCanvasRef.current.height = 720;
    }

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loadAssets]);

  const renderFrame = useCallback((frame: RaceFrame) => {
    const canvas = canvasRef.current;
    if (!canvas || !assetsRef.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { track, male, female, contract, win } = assetsRef.current;
    const { runners, phase } = frame;

    // Use 1280x720 logical size, but canvas might be scaled.
    // We already handle scaling via CSS or initial setup. 
    // Here we assume ctx is already set to 1280x720 or we scale it.
    ctx.clearRect(0, 0, 1280, 720);

    if (phase === "result") {
      ctx.drawImage(win, 0, 0, 1280, 720);
      
      // Winner contract animation
      const p = Math.min(1, (frame.elapsedTime - 20.4) / 0.8);
      const scale = 1 - 0.18 * (1 - p) ** 3;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 3);
      ctx.translate(640, 406);
      ctx.scale(scale, scale);
      ctx.drawImage(contract, -485, -178, 970, 356);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const winner = runners.find(r => r.isWinner);
      if (winner) {
        const title = "CHÚC MỪNG";
        ctx.fillStyle = "#924008";
        fitFont(ctx, title, 30, 720);
        ctx.fillText(title, 0, -98);
        const name = winner.full_name.trim();
        ctx.fillStyle = "#071e50";
        fitFont(ctx, name, 78, 838);
        ctx.fillText(name, 0, -28, 838);
        if (winner.department) {
          ctx.fillStyle = "#354465";
          fitFont(ctx, winner.department, 28, 680);
          ctx.fillText(winner.department, 0, 34, 680);
        }
        const prize = prizeName.toUpperCase();
        const y = winner.department ? 92 : 66;
        fitFont(ctx, prize, 28, 584);
        const width = Math.min(640, ctx.measureText(prize).width + 56);
        panel(ctx, -width / 2, y - 25, width, 50, 25, "#071e50", "#dc9a23");
        ctx.fillStyle = "#ffda69";
        ctx.fillText(prize, 0, y + 2, 584);
      }
      ctx.restore();

      if (lastPhaseRef.current !== "result") {
        lastPhaseRef.current = "result";
        onComplete();
      }
      return;
    }

    // Draw Track
    ctx.drawImage(track, 0, 0, 1280, 720);
    
    // Start & Finish lines
    ctx.strokeStyle = "rgba(34, 211, 238, 0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(224, 345);
    ctx.lineTo(224, 699);
    ctx.stroke();

    // Runners
    // Sort by Y so they overlap correctly
    const sortedRunners = [...runners].sort((a, b) => a.y - b.y);
    
    sortedRunners.forEach(r => {
      if (r.opacity <= 0) return;
      ctx.save();
      ctx.globalAlpha = r.opacity;
      
      const sprite = r.type === "male" ? male : female;
      const frameX = raceData.atlas.boundsX[r.frame % 4];
      const frameY = raceData.atlas.boundsY[Math.floor(r.frame / 4)];
      const fw = 444;
      const fh = 444;
      
      // Draw runner
      const drawW = fw * r.scale;
      const drawH = fh * r.scale;
      // Anchor is hông, but here we simplify to bottom center
      // X in raceData is the edge of the paper.
      // From JSON: "anchorMeaning": "approximate right edge of paper"
      // We need to offset the drawing so the paper edge is at r.x
      const sheetKey = r.type === "male" ? "runner" : "female";
      const [paperEdgeLocalX, paperCenterY] =
          raceData.atlas.sheets[sheetKey][r.frame];
      const screenX = r.x - paperEdgeLocalX * r.scale;
      const screenY = r.y - raceData.atlas.footBaselineY * r.scale;
      
      ctx.drawImage(sprite, frameX, frameY, fw, fh, screenX, screenY, drawW, drawH);
      
      // Draw Name on paper (only if scale is large enough)
      if (r.scale > 0.15) {
        ctx.fillStyle = "#060B1F";
        ctx.font = `bold ${22 * r.scale}px Arial, sans-serif`;
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        const paperCenterX = raceData.atlas.paperCenterX;
        ctx.fillText(r.shortName, screenX + paperCenterX * r.scale, screenY + paperCenterY * r.scale, 52 * r.scale);
      }
      
      ctx.restore();
    });

    // Label only separated lanes. Draw last so another sprite cannot cover text.
    const t = frame.elapsedTime;
    if (t >= 12.7 && (t < 17 || t >= 17.7)) {
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      const final = t >= 17.7;
      const fadeIn = (t - (final ? 17.7 : 12.7)) / 0.22;
      ctx.globalAlpha = Math.min(1, fadeIn, final ? 1 : (17 - t) / 0.22);
      for (const r of runners) {
        if (r.opacity < 0.99 || r.y < 340) continue;
        const h = final ? 60 : 42;
        const max = final ? 330 : 248;
        fitFont(ctx, r.shortName, final ? 35 : 26, max);
        const w = Math.min(max, ctx.measureText(r.shortName).width) + 42;
        const left = r.x - (final ? 106 : 67) - w;
        const cy = r.y - (final ? 41 : 24);
        panel(ctx, left - 2, cy - h / 2 + 3, w + 4, h, 14, "#061539", "#061539");
        panel(ctx, left, cy - h / 2, w, h, 13, final ? "#ffda56" : "#f7feff",
          final ? "#fff3b3" : "#33e6ff");
        ctx.fillStyle = "#061539";
        ctx.fillText(r.shortName, left + w / 2, cy + 2, max);
      }
      ctx.restore();
    }

    if (phase === "racing" && runners.length > 1) {
      ctx.save();
      ctx.textBaseline = "middle";
      const visible = runners.filter(r => r.opacity > 0.5 && r.y > 0)
        .sort((a, b) => a.rank - b.rank).slice(0, 5);
      panel(ctx, 854, 18, 404, 64 + visible.length * 45, 18, "#061433f5", "#4983b3");
      ctx.fillStyle = "#ffda69";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText(`TOP ${visible.length} DẪN ĐẦU`, 876, 49);
      visible.forEach((entry, i) => {
        const y = 92 + 45 * i;
        const accent = i === 0 ? "#ffda69" : "#54e6ff";
        ctx.fillStyle = accent;
        ctx.font = "bold 22px Arial, sans-serif";
        ctx.fillText(String(i + 1), 878, y);
        ctx.fillStyle = i === 0 ? accent : "#fff";
        fitFont(ctx, entry.shortName, 24, 194);
        ctx.fillText(entry.shortName, 910, y, 194);
        ctx.fillStyle = "#314466";
        ctx.fillRect(1120, y - 5, 116, 10);
        ctx.fillStyle = accent;
        ctx.fillRect(1120, y - 5, 116 * entry.progress, 10);
      });
      ctx.restore();
    }

    // Countdown
    if (phase === "countdown") {
      const remaining = 3 - frame.elapsedTime;
      const count = Math.ceil(remaining);
      if (count > 0) {
        ctx.save();
        ctx.fillStyle = "#FFC83D";
        ctx.font = "bold 150px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(count.toString(), 640, 300);
        ctx.restore();
      }
    }
  }, [prizeName, onComplete]);

  const loop = useCallback((time: number) => {
    if (!startTimeRef.current) startTimeRef.current = time;
    
    // If startedAt is provided, synchronize with it
    let elapsed: number;
    if (startedAt) {
        const now = Date.now();
        elapsed = (now - startedAt) / 1000;
    } else {
        elapsed = (time - startTimeRef.current) / 1000;
    }

    const frame = calculateFrame(elapsed, participants, winnerId, { width: 1280, height: 720, vpx: 1 });
    renderFrame(frame);

    if (frame.phase !== "result" || elapsed < 21.2) {
      requestRef.current = requestAnimationFrame(loop);
    }
  }, [participants, winnerId, renderFrame, startedAt]);

  useEffect(() => {
    if (ready) {
      requestRef.current = requestAnimationFrame(loop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [ready, loop]);

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black overflow-hidden">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="h-full w-full object-contain"
        style={{ aspectRatio: "16/9" }}
      />
    </div>
  );
}
