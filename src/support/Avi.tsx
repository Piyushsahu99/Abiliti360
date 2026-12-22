import { useEffect, useRef, type RefObject } from "react";
import { render, type Pose } from "./aviModel";
import "./avi.css";

export function Avi({ pose, pulse }: { pose: Pose; pulse: RefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = -100,
      visible = true;
    const start = performance.now();
    function update() {
      cancelAnimationFrame(frame);
      const animate =
        pose !== "ready" &&
        !reduced.matches &&
        document.documentElement.dataset.motion !== "Reduced" &&
        visible &&
        !document.hidden;
      function draw(now: number) {
        if (now - last >= 33) {
          render(
            ctx!,
            pose,
            (now - start) / 1000,
            animate,
            Math.max(0, 1 - (now - pulse.current) / 155),
          );
          last = now;
        }
        if (animate) frame = requestAnimationFrame(draw);
      }
      last = -100;
      draw(performance.now());
    }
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
      observer.disconnect();
      visibility?.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [pose, pulse]);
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
