"use client";

import { useEffect, useRef, useState } from "react";
import type { LuckyDrawParticipant } from "@/types";

interface Runner extends LuckyDrawParticipant {
  x: number;
  y: number;
  lane: number;
  type: "male" | "female";
  frame: number;
  finished: boolean;
  isWinner: boolean;
}

export function LuckyDrawAnimation({
  runners: initialRunners,
  winnerId,
  prizeName,
  onComplete,
}: {
  runners: LuckyDrawParticipant[];
  winnerId: string;
  prizeName: string;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"countdown" | "racing" | "result">("countdown");
  const [countdown, setCountdown] = useState(3);
  const requestRef = useRef<number>(undefined);
  const startTimeRef = useRef<number>(undefined);
  
  const assets = useRef<{
    track: HTMLImageElement;
    male: HTMLImageElement;
    female: HTMLImageElement;
    contract: HTMLImageElement;
    win: HTMLImageElement;
  }>(undefined);

  const runnersRef = useRef<Runner[]>([]);

  useEffect(() => {
    // Load assets
    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    assets.current = {
      track: loadImg("/games/lucky-draw/track.png"),
      male: loadImg("/games/lucky-draw/runner.png"),
      female: loadImg("/games/lucky-draw/female.png"),
      contract: loadImg("/games/lucky-draw/contract.png"),
      win: loadImg("/games/lucky-draw/win.png"),
    };

    // Initialize runners
    const lanes = [618, 724, 830, 936, 1042].slice(0, initialRunners.length);
    runnersRef.current = initialRunners.map((p, i) => ({
      ...p,
      x: 200,
      y: lanes[i],
      lane: i,
      type: Math.random() > 0.5 ? "male" : "female",
      frame: 0,
      finished: false,
      isWinner: p.id === winnerId,
    }));
  }, [initialRunners, winnerId]);

  useEffect(() => {
    if (phase === "countdown") {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        setPhase("racing");
        startTimeRef.current = performance.now();
      }
    }
  }, [countdown, phase]);

  const draw = (time: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !assets.current) return;

    const { track, male, female, contract, win } = assets.current;
    
    // Clear & Scale (Internal 1920x1080)
    ctx.clearRect(0, 0, 1920, 1080);
    
    if (phase === "result") {
      ctx.drawImage(win, 0, 0, 1920, 1080);
      
      // Draw winner contract
      const winner = runnersRef.current.find(r => r.isWinner);
      if (winner) {
        ctx.drawImage(contract, 960 - 480, 600 - 192, 960, 384);
        ctx.fillStyle = "#060B1F";
        ctx.textAlign = "center";
        ctx.font = "bold 40px 'Be Vietnam Pro'";
        ctx.fillText(prizeName.toUpperCase(), 960, 450);
        
        ctx.font = "bold 70px 'Be Vietnam Pro'";
        ctx.fillText(winner.full_name, 960, 620);
        
        if (winner.department) {
          ctx.font = "30px 'Be Vietnam Pro'";
          ctx.fillText(winner.department, 960, 680);
        }
      }
      return;
    }

    // Draw Track
    ctx.drawImage(track, 0, 0, 1920, 1080);

    // Draw Prize Name
    ctx.fillStyle = "rgba(6, 11, 31, 0.7)";
    ctx.fillRect(0, 0, 1920, 100);
    ctx.fillStyle = "#FFC83D";
    ctx.font = "bold 40px 'Be Vietnam Pro'";
    ctx.textAlign = "center";
    ctx.fillText(prizeName, 960, 65);

    if (phase === "countdown") {
      ctx.fillStyle = "#FFC83D";
      ctx.font = "bold 200px 'Be Vietnam Pro'";
      ctx.fillText(countdown.toString(), 960, 540);
    }

    // Update and draw runners
    const elapsed = time - (startTimeRef.current || 0);
    const racingTime = 8000; // 8 seconds race

    runnersRef.current.forEach(runner => {
      if (phase === "racing" && !runner.finished) {
        // Progress
        const progress = Math.min(elapsed / racingTime, 1);
        
        // Target X: 1720 is finish line.
        // Winner reaches exactly at racingTime. Others are a bit behind.
        const targetX = runner.isWinner ? 1720 : 1600 + Math.random() * 80;
        
        // Add some jitter
        const jitter = Math.sin(elapsed / 200 + runner.lane) * 20;
        runner.x = 200 + (targetX - 200) * progress + jitter;
        
        if (progress >= 1) {
           runner.finished = true;
           if (runner.isWinner) {
             setTimeout(() => setPhase("result"), 1000);
           }
        }

        // Animation frame (12-16 fps)
        runner.frame = Math.floor(elapsed / 80) % 8;
      }

      // Draw Runner
      const sheet = runner.type === "male" ? male : female;
      const sw = 444;
      const sh = 444;
      const sx = (runner.frame % 4) * sw;
      const sy = Math.floor(runner.frame / 4) * sh;
      
      const rh = 150; // Render height
      const rw = (sw / sh) * rh;

      ctx.drawImage(sheet, sx, sy, sw, sh, runner.x - rw/2, runner.y - rh, rw, rh);
      
      // Draw name tag
      ctx.fillStyle = "white";
      ctx.font = "bold 20px 'Be Vietnam Pro'";
      ctx.fillText(runner.full_name, runner.x, runner.y + 30);
    });

    requestRef.current = requestAnimationFrame(draw);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [phase, countdown]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      <canvas
        ref={canvasRef}
        width={1920}
        height={1080}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
