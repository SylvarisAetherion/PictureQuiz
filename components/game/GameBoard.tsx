"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DIFFICULTY_LABEL, DIFFICULTY_STYLE, cn } from "@/lib/utils";
import type { GameQuestion } from "@/types";

type StageQuestion = GameQuestion | {id:string; prompt:string; hint:string; sort_order:number; answer:string};

export function GameBoard({words=false}:{words?:boolean}) {
  const selection = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const [questions, setQuestions] = useState<StageQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const selectedIndex = questions.findIndex((q) => q.id === selectedId);
  const selected = selectedIndex >= 0 ? questions[selectedIndex] : null;

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(words ? "/api/game/words" : "/api/game/questions", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { questions: StageQuestion[] };
      setQuestions(json.questions);
      // Đổ sẵn đáp án vào state
      const initialAnswers: Record<string, string> = {};
      json.questions.forEach((q) => {
        initialAnswers[q.id] = q.answer;
      });
      setAnswers(initialAnswers);
    } catch {
      setLoadError("Không tải được câu hỏi. Kiểm tra kết nối mạng và thử lại.");
    } finally {
      setLoading(false);
    }
  }, [words]);

  useEffect(() => {
    load();
  }, [load]);

  const select = useCallback((id: string) => {
    selection.current++;
    setSelectedId(id);
    setRevealed(false);
  }, []);

  const goRelative = useCallback(
    (delta: number) => {
      if (questions.length === 0) return;
      const base = selectedIndex === -1 ? (delta > 0 ? -1 : questions.length) : selectedIndex;
      const next = base + delta;
      if (next < 0 || next >= questions.length) return;
      select(questions[next].id);
    },
    [questions, selectedIndex, select],
  );

  const toggleAnswer = useCallback(() => {
    if (!selected) return;
    if (revealed) {
      setRevealed(false);
      return;
    }
    setRevealed(true);
    setDone((prev) => new Set(prev).add(selected.id));
  }, [selected, revealed]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await rootRef.current?.requestFullscreen();
      }
    } catch {
      // Trình duyệt không hỗ trợ hoặc bị chặn: bỏ qua.
    }
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Phím tắt
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goRelative(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goRelative(-1);
      } else if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        toggleAnswer();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goRelative, toggleAnswer, toggleFullscreen]);

  // Bỏ focus khỏi nút sau khi bấm để phím Space luôn là "hiện/ẩn đáp án".
  const blurAfter = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    fn();
  };

  const imgBroken = selected ? Array.from(brokenImages).some(k => k.startsWith(selected.id)) : false;
  const imgLoaded = selected ? Array.from(loadedImages).some(k => k.startsWith(selected.id)) : false;

  return (
    <div
      ref={rootRef}
      className="flex min-h-screen flex-col bg-navy-950 p-4 sm:p-6 lg:h-screen lg:overflow-auto"
    >
      {/* Header */}
      <header className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="group">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            <span className="text-gold">{words?"SAY THE":"NHÌN HÌNH"}</span>{" "}
            <span className="bg-gradient-to-r from-neon to-neon-pink bg-clip-text text-transparent">
              {words?"WORD":"ĐOÁN CHỮ"}
            </span>
          </h1>
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={blurAfter(toggleFullscreen)}
            className="btn-secondary"
            title="Phím tắt: F"
          >
            {isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
          </button>
          <Link href="/" className="btn-secondary">
            Chọn game
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-1 items-center justify-center text-xl text-white/60">
          Đang tải câu hỏi…
        </div>
      ) : loadError ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-lg text-rose-300">{loadError}</p>
          <button type="button" onClick={load} className="btn-primary">
            Thử lại
          </button>
        </div>
      ) : questions.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-2xl font-bold">Chưa có câu hỏi nào</p>
          <p className="text-white/60">Quản trị viên cần thêm câu hỏi trước khi chơi.</p>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Stage */}
          <section className="flex min-h-0 flex-col gap-4">
            <div className="relative group flex min-h-[320px] flex-1 items-center justify-center overflow-hidden rounded-3xl bg-navy-900 ring-2 ring-neon/30 shadow-[0_0_60px_-10px_rgba(34,211,238,0.35)]">
              {!selected ? (
                <div className="px-6 text-center">
                  <p className="text-3xl font-extrabold text-gold sm:text-5xl">
                    Chọn một câu hỏi
                  </p>
                  <p className="mt-3 text-lg text-white/60">
                    Bấm vào một ô số để bắt đầu.
                  </p>
                </div>
              ) : "prompt" in selected ? (
                <div key={selected.id} className="max-h-full w-full overflow-auto p-6 text-center">
                  <div className="mb-6 font-bold uppercase tracking-widest text-neon">Câu {selectedIndex+1}</div>
                  <h2 className="break-words text-[clamp(1.5rem,3.3vw,4rem)] font-extrabold leading-snug">{selected.prompt}</h2>
                  <div className="mt-8 text-5xl font-bold text-gold sm:text-6xl">{selected.hint.toLocaleUpperCase("vi")}<span className="ml-3 inline-block w-1/3 border-b-4 border-dashed border-gold/60" /></div>
                </div>
              ) : imgBroken ? (
                <div className="px-6 text-center">
                  <p className="text-2xl font-bold text-rose-300">Không tải được ảnh</p>
                  <button
                    type="button"
                    className="btn-secondary mt-4"
                    onClick={() =>
                      setBrokenImages((prev) => {
                        const n = new Set(prev);
                        n.delete(selected.id);
                        return n;
                      })
                    }
                  >
                    Tải lại ảnh
                  </button>
                </div>
              ) : (
                <div
                  className={cn(
                    "grid h-full w-full gap-4 p-4 place-items-center justify-center",
                    selected.image_urls.length === 1
                      ? "grid-cols-1"
                      : "grid-cols-2",
                  )}
                >
                  {selected.image_urls.map((url, i) => (
                    <div
                      key={url + i}
                      className={cn(
                        "relative flex min-h-0 h-full w-full items-center justify-center",
                        selected.image_urls.length > 2 && i === selected.image_urls.length - 1 && selected.image_urls.length % 2 !== 0 && "col-span-2"
                      )}
                    >
                      {!loadedImages.has(selected.id + "-" + i) && !brokenImages.has(selected.id + "-" + i) && (
                        <div className="absolute inset-0 flex items-center justify-center text-white/50">
                          Đang tải…
                        </div>
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Câu hỏi ${selectedIndex + 1} - Ảnh ${i + 1}`}
                        onLoad={() =>
                          setLoadedImages((prev) => new Set(prev).add(selected.id + "-" + i))
                        }
                        onError={() =>
                          setBrokenImages((prev) => new Set(prev).add(selected.id + "-" + i))
                        }
                        className={cn(
                          "h-full max-h-full w-full object-contain animate-fade",
                          !loadedImages.has(selected.id + "-" + i) && "opacity-0",
                          brokenImages.has(selected.id + "-" + i) && "hidden",
                        )}
                      />
                      {brokenImages.has(selected.id + "-" + i) && (
                        <div className="text-sm text-rose-300">Lỗi tải ảnh</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selected && "difficulty" in selected && (
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <span className="rounded-xl bg-navy-950/80 px-3.5 py-1.5 text-lg font-extrabold text-gold ring-1 ring-gold/40 backdrop-blur">
                    Câu {selectedIndex + 1}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 backdrop-blur ${DIFFICULTY_STYLE[selected.difficulty]}`}
                  >
                    {DIFFICULTY_LABEL[selected.difficulty]}
                  </span>
                </div>
              )}
            </div>

            {/* Answer */}
            <div
              className="flex min-h-[88px] items-center justify-center rounded-2xl bg-navy-900 px-6 py-4 text-center ring-1 ring-white/10"
              aria-live="polite"
            >
              {revealed && selected ? (
                <p
                  key={selected.id + "-answer"}
                  className={words?"animate-pop break-words text-[clamp(1.3rem,3vw,3rem)] font-extrabold leading-tight text-gold":"animate-pop text-3xl font-extrabold uppercase tracking-wide text-gold sm:text-5xl lg:text-6xl"}
                >
                  {answers[selected.id]}
                </p>
              ) : (
                <p className="text-xl font-semibold tracking-[0.3em] text-white/25 sm:text-3xl">
                  {selected ? "? ? ? ? ?" : "—"}
                </p>
              )}
            </div>

            {/* Controls */}
            <div className="grid grid-cols-[1fr_2fr_1fr] gap-3">
              <button
                type="button"
                onClick={blurAfter(() => goRelative(-1))}
                disabled={!selected || selectedIndex <= 0}
                className="btn-secondary py-4 text-base sm:text-lg"
              >
                ← Câu trước
              </button>
              <button
                type="button"
                onClick={blurAfter(toggleAnswer)}
                disabled={!selected}
                className="btn-primary py-4 text-lg sm:text-2xl"
              >
                {revealed ? "Ẩn đáp án" : "Hiện đáp án"}
              </button>
              <button
                type="button"
                onClick={blurAfter(() => goRelative(1))}
                disabled={selectedIndex >= questions.length - 1}
                className="btn-secondary py-4 text-base sm:text-lg"
              >
                Câu sau →
              </button>
            </div>
          </section>

          {/* Question grid */}
          <aside className="flex min-h-0 flex-col justify-start rounded-3xl bg-navy-900/80 p-4 ring-1 ring-white/10">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-lg font-bold">Câu hỏi</h2>
              <span className="text-sm text-white/50">
                {done.size}/{questions.length} đã xem
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-1 content-start lg:flex-1">
              {questions.map((q, i) => {
                const isSelected = q.id === selectedId;
                const isDone = done.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={blurAfter(() => select(q.id))}
                    aria-label={`Câu ${i + 1}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "aspect-square rounded-xl text-xl font-extrabold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-neon",
                      isSelected
                        ? "scale-105 bg-gold text-navy-950 shadow-[0_0_24px_rgba(255,200,61,0.6)]"
                        : isDone
                          ? "bg-navy-800 text-white/35 ring-1 ring-white/10 hover:bg-navy-700"
                          : "bg-navy-700 text-white ring-1 ring-neon/30 hover:bg-navy-800 hover:ring-neon",
                    )}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 hidden text-xs text-white/40 lg:block">
              Phím tắt: ← → chuyển câu · Space hiện/ẩn đáp án · F toàn màn hình
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
