import { useEffect, useRef, type RefObject } from "react";
import { render, type Pose } from "./aviModel";
import "./avi.css";

export type AviMood = "welcome" | "care" | "happy";
export function Avi({
  pose,
  pulse,
  mood = "welcome",
  paused = false,
}: {
  pose: Pose;
  pulse: RefObject<number>;
  mood?: AviMood;
  paused?: boolean;
}) {
  const reaction =
    pose === "ready"
      ? mood
      : (
          {
            thinking: "think",
            listening: "listen",
            speaking: "talk",
          } as const
        )[pose];
  const canvas = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const repaint = useRef<(() => void) | null>(null);
  useEffect(() => {
    pausedRef.current = paused;
    repaint.current?.();
  }, [paused]);
  const portraits = useRef(new Map<typeof reaction, HTMLImageElement>());
  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = -100,
      visible = true;
    const start = performance.now();
    // Keep the offline drawing available until the requested portrait loads.
    let picture = portraits.current.get(reaction);
    const portrait = picture ? null : new Image();
    if (portrait) {
      portrait.onload = () => {
        picture = portrait;
        portraits.current.set(reaction, portrait);
        update();
      };
      portrait.onerror = () => {
        picture = undefined;
        update();
      };
      portrait.src = "/avi/" + reaction + ".webp";
    }
    function update() {
      cancelAnimationFrame(frame);
      const animate =
        !pausedRef.current &&
        pose !== "ready" &&
        !reduced.matches &&
        document.documentElement.dataset.motion !== "Reduced" &&
        visible &&
        !document.hidden;
      function draw(now: number) {
        if (now - last >= 33) {
          if (picture) {
            node!.dataset.portrait = reaction;
            const c = ctx!;
            c.resetTransform();
            c.clearRect(0, 0, 520, 520);
            c.drawImage(picture, 14, 14, 492, 492);
            if (animate) {
              const strength =
                pose === "speaking"
                  ? Math.max(0, 1 - (now - pulse.current) / 180)
                  : (1 + Math.sin((now - start) / 320)) / 2;
              c.beginPath();
              c.arc(260, 260, 251, 0, 2 * Math.PI);
              c.strokeStyle =
                "rgba(160,255,235," + (0.35 + 0.55 * strength) + ")";
              c.lineWidth = 5 + 6 * strength;
              c.stroke();
            }
          } else {
            delete node!.dataset.portrait;
            render(
              ctx!,
              pose,
              (now - start) / 1000,
              animate,
              Math.max(0, 1 - (now - pulse.current) / 155),
            );
          }
          last = now;
        }
        if (animate) frame = requestAnimationFrame(draw);
      }
      last = -100;
      draw(performance.now());
    }
    repaint.current = update;
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-motion"],
    });
    const visibility =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
    visibility?.observe(node);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      if (portrait) portrait.onload = portrait.onerror = null;
      delete node.dataset.portrait;
      repaint.current = null;
      observer.disconnect();
      visibility?.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [pose, pulse, reaction]);
  return (
    <canvas
      width="520"
      height="520"
      ref={canvas}
      aria-hidden="true"
      data-pose={pose}
    />
  );
}
