"use client";

import React, { useEffect, useRef } from "react";

export function DarkModeSpidersCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const { sin, cos, PI, hypot, min, max } = Math;

    const rnd = (x = 1, dx = 0) => Math.random() * x + dx;
    const many = <T,>(n: number, f: (i: number) => T): T[] =>
      Array.from({ length: n }, (_, i) => f(i));
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const noise = (x: number, y: number, t = 101) => {
      const w0 = sin(0.3 * x + 1.4 * t + 2.0 + 2.5 * sin(0.4 * y + -1.3 * t + 1.0));
      const w1 = sin(0.2 * y + 1.5 * t + 2.8 + 2.3 * sin(0.5 * x + -1.2 * t + 0.5));
      return w0 + w1;
    };
    const pt = (x: number, y: number) => ({ x, y });

    const drawCircle = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r, 0, 0, PI * 2);
      ctx.fill();
    };

    const drawLine = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      many(100, (i) => {
        const frac = (i + 1) / 100;
        const lx = lerp(x0, x1, frac);
        const ly = lerp(y0, y1, frac) + noise(lx * 0.05, y0 * 0.05) * 1.5;
        ctx.lineTo(lx, ly);
      });
      ctx.stroke();
    };

    const spawn = () => {
      const pts = many(333, () => ({
        x: rnd(window.innerWidth),
        y: rnd(window.innerHeight),
        len: 0,
        r: 0,
      }));

      const pts2 = many(9, (i) => ({
        x: cos((i / 9) * PI * 2),
        y: sin((i / 9) * PI * 2),
      }));

      const seed = rnd(100);
      let tx = rnd(window.innerWidth);
      let ty = rnd(window.innerHeight);
      let x = rnd(window.innerWidth);
      let y = rnd(window.innerHeight);
      const kx = rnd(0.5, 0.5);
      const ky = rnd(0.5, 0.5);
      const walkRadius = pt(rnd(50, 50), rnd(50, 50));
      const r = window.innerWidth / rnd(100, 150);

      function paintPt(p: { x: number; y: number; len: number; r: number }) {
        pts2.forEach((pt2) => {
          if (!p.len) return;
          drawLine(
            lerp(x + pt2.x * r, p.x, p.len * p.len),
            lerp(y + pt2.y * r, p.y, p.len * p.len),
            x + pt2.x * r,
            y + pt2.y * r
          );
        });
        drawCircle(p.x, p.y, p.r);
      }

      return {
        follow(nx: number, ny: number) {
          tx = nx;
          ty = ny;
        },
        tick(t: number) {
          const selfMoveX = cos(t * kx + seed) * walkRadius.x;
          const selfMoveY = sin(t * ky + seed) * walkRadius.y;
          const fx = tx + selfMoveX;
          const fy = ty + selfMoveY;

          x += min(window.innerWidth / 100, (fx - x) / 10);
          y += min(window.innerWidth / 100, (fy - y) / 10);

          let i = 0;
          pts.forEach((p) => {
            const dx = p.x - x;
            const dy = p.y - y;
            const len = hypot(dx, dy);
            let pr = min(2, window.innerWidth / len / 5);
            const increasing = len < window.innerWidth / 10 && i++ < 8;
            const dir = increasing ? 0.1 : -0.1;
            if (increasing) pr *= 1.5;
            p.r = pr;
            p.len = max(0, min(1, p.len + dir));
            paintPt(p);
          });
        },
      };
    };

    const spiders = many(2, spawn);

    const handlePointerMove = (e: PointerEvent) => {
      spiders.forEach((spider) => {
        spider.follow(e.clientX, e.clientY);
      });
    };

    window.addEventListener("pointermove", handlePointerMove);

    const drawCelestialBody = (t: number, isLight: boolean) => {
      const cx = w - min(110, w * 0.14);
      const cy = min(110, h * 0.16);
      const radius = min(32, w * 0.045);

      ctx.save();
      ctx.globalAlpha = isLight ? 0.9 : 0.7;
      if (isLight) {
        ctx.fillStyle = ctx.strokeStyle = "#FACC15";
      }

      if (isLight) {
        // Sun: filled yellow core + sketchy ring + radiating rays in the same line style as the spiders
        drawCircle(cx, cy, radius * 0.96);
        const ringPts = 18;
        for (let i = 0; i < ringPts; i++) {
          const a0 = (i / ringPts) * PI * 2 + t * 0.08;
          const a1 = ((i + 1) / ringPts) * PI * 2 + t * 0.08;
          const x0 = cx + cos(a0) * radius;
          const y0 = cy + sin(a0) * radius;
          const x1 = cx + cos(a1) * radius;
          const y1 = cy + sin(a1) * radius;
          drawLine(x0, y0, x1, y1);
          drawCircle(x0, y0, 1.4);
        }

        const rayCount = 12;
        for (let i = 0; i < rayCount; i++) {
          const angle = (i / rayCount) * PI * 2 + t * 0.12;
          const innerR = radius * 1.25;
          const outerR = radius * (i % 2 === 0 ? 2.05 : 1.7) + sin(t * 1.5 + i) * 3;
          drawLine(
            cx + cos(angle) * innerR,
            cy + sin(angle) * innerR,
            cx + cos(angle) * outerR,
            cy + sin(angle) * outerR
          );
          drawCircle(cx + cos(angle) * outerR, cy + sin(angle) * outerR, 1.3);
        }
      } else {
        // Moon: crescent formed from two offset arcs in the same sketchy line style
        const outerSteps = 18;
        const startA = -PI * 0.65;
        const endA = PI * 0.65;
        for (let i = 0; i < outerSteps; i++) {
          const a0 = lerp(startA, endA, i / outerSteps);
          const a1 = lerp(startA, endA, (i + 1) / outerSteps);
          const x0 = cx + cos(a0) * radius;
          const y0 = cy + sin(a0) * radius;
          const x1 = cx + cos(a1) * radius;
          const y1 = cy + sin(a1) * radius;
          drawLine(x0, y0, x1, y1);
          drawCircle(x0, y0, 1.3);
        }

        const innerCx = cx + radius * 0.42;
        const innerR = radius * 0.88;
        const innerStart = -PI * 0.55;
        const innerEnd = PI * 0.55;
        for (let i = 0; i < outerSteps; i++) {
          const a0 = lerp(innerStart, innerEnd, i / outerSteps);
          const a1 = lerp(innerStart, innerEnd, (i + 1) / outerSteps);
          const x0 = innerCx + cos(a0) * innerR;
          const y0 = cy + sin(a0) * innerR;
          const x1 = innerCx + cos(a1) * innerR;
          const y1 = cy + sin(a1) * innerR;
          drawLine(x0, y0, x1, y1);
          if (i % 2 === 0) drawCircle(x0, y0, 1.1);
        }

        // Connect crescent tips
        drawLine(
          cx + cos(startA) * radius,
          cy + sin(startA) * radius,
          innerCx + cos(innerStart) * innerR,
          cy + sin(innerStart) * innerR
        );
        drawLine(
          cx + cos(endA) * radius,
          cy + sin(endA) * radius,
          innerCx + cos(innerEnd) * innerR,
          cy + sin(innerEnd) * innerR
        );
      }

      ctx.restore();
    };

    let rafId = 0;
    const anim = (ms: number) => {
      if (w !== window.innerWidth) w = canvas.width = window.innerWidth;
      if (h !== window.innerHeight) h = canvas.height = window.innerHeight;

      const isLight = document.documentElement.classList.contains("light");
      ctx.fillStyle = isLight ? "#38BDF8" : "#000";
      drawCircle(0, 0, w * 10);
      ctx.fillStyle = ctx.strokeStyle = "#fff";
      const t = ms / 1000;
      spiders.forEach((spider) => spider.tick(t));
      drawCelestialBody(t, isLight);

      rafId = requestAnimationFrame(anim);
    };

    rafId = requestAnimationFrame(anim);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="koma-stars-layer pointer-events-none fixed inset-0 z-0 select-none"
    />
  );
}
