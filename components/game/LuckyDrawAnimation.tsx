import { useEffect, useRef, useState, useCallback } from "react";
import { LuckyDrawParticipant } from "@/types";
import { calculateFrame } from "@/lib/lucky-draw/engine";
import { RaceFrame, RunnerState } from "@/lib/lucky-draw/types";
import raceData from "@/assets/race-60.json";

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
    const { runners, phase, top5 } = frame;

    // Use 1280x720 logical size, but canvas might be scaled.
    // We already handle scaling via CSS or initial setup. 
    // Here we assume ctx is already set to 1280x720 or we scale it.
    ctx.clearRect(0, 0, 1280, 720);

    if (phase === "result") {
      ctx.drawImage(win, 0, 0, 1280, 720);
      
      // Winner contract animation
      const p = Math.min(1, (frame.elapsedTime - 20.4) / 0.8);
      const scale = 0.2 + 0.8 * p;
      const opacity = p;
      
      ctx.save();
      ctx.globalAlpha = opacity;
      const cw = 648;
      const ch = 259;
      const cx = 640;
      const cy = 414;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.drawImage(contract, -cw/2, -ch/2, cw, ch);
      
      ctx.fillStyle = "#060B1F";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      
      // Prize
      ctx.font = "bold 25px var(--font-sans)";
      ctx.fillText("CHÚC MỪNG", 0, -62);
      
      // Winner Name
      const winner = runners.find(r => r.isWinner);
      if (winner) {
        ctx.font = "bold 50px var(--font-sans)";
        ctx.fillText(winner.full_name, 0, -2);
        
        ctx.font = "22px var(--font-sans)";
        ctx.fillText(winner.department || "", 0, 54);
        
        ctx.fillStyle = "rgba(6, 11, 31, 0.8)";
        ctx.font = "bold 20px var(--font-sans)";
        ctx.fillText(prizeName.toUpperCase(), 0, 96);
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
      const paperEdgeLocalX = raceData.atlas.sheets[r.type][r.frame][0];
      const screenX = r.x - paperEdgeLocalX * r.scale;
      const screenY = r.y - raceData.atlas.footBaselineY * r.scale;
      
      ctx.drawImage(sprite, frameX, frameY, fw, fh, screenX, screenY, drawW, drawH);
      
      // Draw Name on paper (only if scale is large enough)
      if (r.scale > 0.15) {
        ctx.fillStyle = "#060B1F";
        ctx.font = `bold ${10 * (r.scale / 0.2)}px var(--font-sans)`;
        ctx.textAlign = "center";
        const paperCenterX = raceData.atlas.paperCenterX;
        const paperCenterY = raceData.atlas.sheets[r.type][r.frame][1];
        ctx.fillText(r.shortName, screenX + paperCenterX * r.scale, screenY + paperCenterY * r.scale);
      }
      
      // Draw Name Tag (only in closer views)
      if (r.opacity > 0.8 && r.scale > 0.15) {
          const tag = raceData.label;
          const tagX = r.x + tag.leftFromX * (r.scale / 0.12); // Adjust based on scale
          const tagY = r.y - 50 * (r.scale / 0.12);
          // Simplified tag drawing
          ctx.fillStyle = "rgba(6, 11, 31, 0.6)";
          ctx.roundRect(tagX, tagY, tag.width * (r.scale / 0.12), tag.height * (r.scale / 0.12), 5);
          ctx.fill();
          ctx.fillStyle = "#FFF";
          ctx.font = `${tag.font * (r.scale / 0.12)}px var(--font-sans)`;
          ctx.textAlign = "left";
          ctx.fillText(r.shortName, tagX + 10, tagY + 24 * (r.scale / 0.12));
      }

      ctx.restore();
    });

    // Top 5 Overlay
    if (phase === "racing" && runners.length > 5) {
        ctx.save();
        ctx.fillStyle = "rgba(6, 11, 31, 0.8)";
        ctx.roundRect(951, 20, 300, 235, 10);
        ctx.fill();
        ctx.fillStyle = "#FFC83D";
        ctx.font = "bold 18px var(--font-sans)";
        ctx.fillText("TOP 5 DẪN ĐẦU", 970, 45);
        
        top5.forEach((t, i) => {
            const y = 80 + i * 35;
            ctx.fillStyle = "#FFF";
            ctx.font = "16px var(--font-sans)";
            ctx.fillText(`${i+1}. ${t.name}`, 970, y);
            // Progress bar
            ctx.fillStyle = "rgba(255,255,255,0.2)";
            ctx.fillRect(1100, y - 12, 130, 10);
            ctx.fillStyle = "#22D3EE";
            ctx.fillRect(1100, y - 12, 130 * t.progress, 10);
        });
        ctx.restore();
    }

    // Countdown
    if (phase === "countdown") {
      const remaining = 3 - frame.elapsedTime;
      const count = Math.ceil(remaining);
      if (count > 0) {
        ctx.fillStyle = "#FFC83D";
        ctx.font = "bold 150px var(--font-sans)";
        ctx.textAlign = "center";
        ctx.fillText(count.toString(), 640, 300);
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

    if (frame.phase !== "result" || elapsed < 25) {
      requestRef.current = requestAnimationFrame(loop);
    }
  }, [participants, winnerId, renderFrame, startedAt]);

  useEffect(() => {
    if (ready) {
      requestRef.current = requestAnimationFrame(loop);
    }
  }, [ready, loop]);

  return (
    <div className="flex h-full w-full items-center justify-center bg-black overflow-hidden">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="max-h-full max-w-full object-contain"
        style={{ aspectRatio: "16/9" }}
      />
    </div>
  );
}
