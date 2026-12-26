"use client";

import { useEffect, useRef } from "react";

// Change these to customise the animated background.
const SETTINGS = {
  nodes: 110,          // dots on a large screen
  nodesSmall: 55,      // dots on phones and slower devices
  linkDistance: 0.52,  // higher means more connecting lines
  spin: 0.00006,       // rotation speed
  mouseTilt: 0.35,     // how much the network follows the mouse
  pulses: 14,          // bright "signals" travelling along lines
  line: "124, 201, 255",
  dot: "237, 246, 255",
  pulse: "52, 120, 246",
  labels: ["Python", "Marketing", "Design", "SQL", "Finance", "Research", "Writing", "Product"],
};

type Point = { x: number; y: number; z: number };

export default function SignalNetwork({ labels = true }: { labels?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return; // the CSS gradient behind it is the fallback

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 700 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const count = small ? SETTINGS.nodesSmall : SETTINGS.nodes;

    // A fixed "random" sequence, so the shape is the same on every visit.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const points: Point[] = Array.from({ length: count }, () => ({
      x: random() * 2 - 1, y: (random() * 2 - 1) * 0.75, z: random() * 2 - 1,
    }));
    const links: [number, number][] = [];
    points.forEach((a, i) => points.forEach((b, j) => {
      if (j > i && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < SETTINGS.linkDistance) links.push([i, j]);
    }));

    let width = 0, height = 0, frame = 0, visible = true;
    const mouse = { x: 0, y: 0 }, eased = { x: 0, y: 0 };

    // Turn a 3D point into a spot on the flat screen. Nearer points are bigger and brighter.
    const project = (p: Point, turn: number, tilt: number) => {
      const x = p.x * Math.cos(turn) - p.z * Math.sin(turn);
      const z = p.x * Math.sin(turn) + p.z * Math.cos(turn);
      const y = p.y * Math.cos(tilt) - z * Math.sin(tilt);
      const depth = p.y * Math.sin(tilt) + z * Math.cos(tilt);
      const scale = 2.6 / (2.6 + depth);
      return { x: width / 2 + x * scale * width * 0.42, y: height / 2 + y * scale * height * 0.5, scale };
    };

    const draw = (time: number) => {
      eased.x += (mouse.x - eased.x) * 0.04;
      eased.y += (mouse.y - eased.y) * 0.04;
      const turn = time * SETTINGS.spin + eased.x * SETTINGS.mouseTilt;
      const tilt = 0.25 + eased.y * SETTINGS.mouseTilt;
      const spots = points.map((p) => project(p, turn, tilt));
      ctx.clearRect(0, 0, width, height);

      ctx.lineWidth = 1;
      for (const [i, j] of links) {
        const a = spots[i], b = spots[j];
        ctx.strokeStyle = `rgba(${SETTINGS.line}, ${0.16 * Math.min(a.scale, b.scale) ** 2})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (let n = 0; n < SETTINGS.pulses && links.length; n++) {
        const [i, j] = links[(n * 37) % links.length];
        const t = (time * 0.00025 + n / SETTINGS.pulses) % 1;
        const a = spots[i], b = spots[j];
        ctx.fillStyle = `rgba(${SETTINGS.pulse}, ${Math.sin(t * Math.PI)})`;
        ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 3.2, 0, 7); ctx.fill();
      }
      spots.forEach((s, i) => {
        ctx.fillStyle = `rgba(${SETTINGS.dot}, ${Math.min(1, 0.25 + (s.scale - 0.7))})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, 1.8 * s.scale, 0, 7); ctx.fill();
        const name = labels && !small && i % 12 === 0 ? SETTINGS.labels[i / 12] : "";
        if (name && s.scale > 0.85) {
          ctx.font = `${Math.round(12 * s.scale)}px sans-serif`;
          ctx.fillStyle = `rgba(${SETTINGS.line}, ${s.scale - 0.4})`;
          ctx.fillText(name, s.x + 8, s.y - 6);
        }
      });
    };

    const loop = (time: number) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still) draw(0);
      else if (visible) frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      run();
    };
    const move = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
    };
    // Stop drawing when the animation is scrolled out of view.
    const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });

    resize();
    watcher.observe(canvas);
    window.addEventListener("resize", resize);
    if (!still) window.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
    };
  }, [labels]);

  return <canvas ref={ref} className="network" aria-hidden="true" />;
}
