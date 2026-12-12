import React, { useEffect, useRef } from "react";

/**
 * Full-bleed atmospheric ancient Mayan/Aztec lost temple backdrop with
 * carved monolithic stone pillars, hanging jungle vines, flickering braziers,
 * and an animated canvas particle field (golden dust motes, embers, fireflies).
 */
export default function TempleBackdrop({ celebrationMode = false, freeSpinMode = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const count = celebrationMode ? 95 : 52;
    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * (celebrationMode ? 3.2 : 2.2) + 0.8,
      vx: (Math.random() - 0.5) * (celebrationMode ? 1.1 : 0.35),
      vy: -(Math.random() * (celebrationMode ? 1.8 : 0.65) + 0.18),
      alpha: Math.random() * 0.65 + 0.2,
      phase: Math.random() * Math.PI * 2,
      kind: idx % 3 === 0 ? "jade" : idx % 5 === 0 ? "ember" : "gold",
    }));

    const render = (time) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(time * 0.0008 + p.phase) * 0.22;
        p.y += p.vy;

        if (p.y < -15) {
          p.y = height + 15;
          p.x = Math.random() * width;
        }
        if (p.x < -15) p.x = width + 15;
        if (p.x > width + 15) p.x = -15;

        const pulse = 0.6 + 0.4 * Math.sin(time * 0.0025 + p.phase);
        const a = p.alpha * pulse;

        let color;
        if (p.kind === "jade") {
          color = freeSpinMode
            ? `rgba(45, 212, 191, ${a})`
            : `rgba(52, 211, 153, ${a * 0.85})`;
        } else if (p.kind === "ember") {
          color = `rgba(251, 146, 60, ${a})`;
        } else {
          color = `rgba(253, 224, 71, ${a})`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowBlur = p.r * 5;
        ctx.shadowColor = color;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [celebrationMode, freeSpinMode]);

  return (
    <div
      className={`temple-backdrop ${freeSpinMode ? "is-freespin" : ""} ${
        celebrationMode ? "is-celebration" : ""
      }`}
      aria-hidden="true"
    >
      {/* Distant sunbeam canopy rays */}
      <div className="temple-sunbeams" />

      {/* Left carved monolithic pillar & flickering torch brazier */}
      <svg
        className="temple-pillar temple-pillar-left"
        viewBox="0 0 220 900"
        preserveAspectRatio="xMinYMid slice"
      >
        <defs>
          <linearGradient id="pillarStoneL" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#070e0e" />
            <stop offset="68%" stopColor="#122120" />
            <stop offset="100%" stopColor="#1d3330" />
          </linearGradient>
          <radialGradient id="torchGlowL" cx="75%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="30%" stopColor="#f97316" stopOpacity="0.55" />
            <stop offset="70%" stopColor="#ea580c" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="138" height="900" fill="url(#pillarStoneL)" />
        <rect x="132" y="0" width="8" height="900" fill="#2c443f" opacity="0.55" />
        {/* Mayan stepped relief carvings */}
        {[80, 220, 360, 500, 640, 780].map((y) => (
          <g key={y} opacity="0.32" stroke="#d4a13e" strokeWidth="2" fill="none">
            <rect x="22" y={y} width="92" height="96" rx="4" />
            <path d={`M38 ${y + 20} H98 V${y + 76} H54 V${y + 38} H82 V${y + 60} H68`} />
          </g>
        ))}
        {/* Hanging emerald jungle vines */}
        <path
          d="M126 0 C156 120, 108 240, 148 390 C166 470, 124 560, 144 680"
          stroke="#134e4a"
          strokeWidth="5"
          fill="none"
          opacity="0.7"
        />
        <ellipse cx="145" cy="128" rx="16" ry="7" transform="rotate(28 145 128)" fill="#0f766e" opacity="0.6" />
        <ellipse cx="128" cy="214" rx="18" ry="8" transform="rotate(-22 128 214)" fill="#115e59" opacity="0.65" />
        <ellipse cx="152" cy="430" rx="15" ry="7" transform="rotate(35 152 430)" fill="#0d9488" opacity="0.45" />
        {/* Torch glow & iron brazier */}
        <circle className="torch-aura" cx="158" cy="312" r="105" fill="url(#torchGlowL)" />
        <path d="M132 346 L176 346 L168 372 L138 372 Z" fill="#292524" stroke="#b45309" strokeWidth="2" />
        <path d="M128 346 H180" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        <path
          className="torch-flame"
          d="M155 344 C138 330, 142 304, 155 282 C169 306, 174 328, 155 344 Z"
          fill="#fb923c"
        />
        <path
          className="torch-flame-inner"
          d="M155 342 C146 332, 148 314, 155 298 C163 314, 164 331, 155 342 Z"
          fill="#fef08a"
        />
      </svg>

      {/* Right carved monolithic pillar & flickering torch brazier */}
      <svg
        className="temple-pillar temple-pillar-right"
        viewBox="0 0 220 900"
        preserveAspectRatio="xMaxYMid slice"
      >
        <defs>
          <linearGradient id="pillarStoneR" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#070e0e" />
            <stop offset="68%" stopColor="#122120" />
            <stop offset="100%" stopColor="#1d3330" />
          </linearGradient>
          <radialGradient id="torchGlowR" cx="25%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="30%" stopColor="#f97316" stopOpacity="0.55" />
            <stop offset="70%" stopColor="#ea580c" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="82" y="0" width="138" height="900" fill="url(#pillarStoneR)" />
        <rect x="80" y="0" width="8" height="900" fill="#2c443f" opacity="0.55" />
        {[80, 220, 360, 500, 640, 780].map((y) => (
          <g key={y} opacity="0.32" stroke="#d4a13e" strokeWidth="2" fill="none">
            <rect x="106" y={y} width="92" height="96" rx="4" />
            <path d={`M182 ${y + 20} H122 V${y + 76} H166 V${y + 38} H138 V${y + 60} H152`} />
          </g>
        ))}
        <path
          d="M94 0 C64 130, 112 260, 70 400 C54 480, 96 575, 76 700"
          stroke="#134e4a"
          strokeWidth="5"
          fill="none"
          opacity="0.7"
        />
        <ellipse cx="75" cy="140" rx="16" ry="7" transform="rotate(-28 75 140)" fill="#0f766e" opacity="0.6" />
        <ellipse cx="92" cy="240" rx="18" ry="8" transform="rotate(24 92 240)" fill="#115e59" opacity="0.65" />
        <circle className="torch-aura" cx="62" cy="312" r="105" fill="url(#torchGlowR)" />
        <path d="M44 346 L88 346 L82 372 L52 372 Z" fill="#292524" stroke="#b45309" strokeWidth="2" />
        <path d="M40 346 H92" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        <path
          className="torch-flame"
          d="M65 344 C48 330, 52 304, 65 282 C79 306, 84 328, 65 344 Z"
          fill="#fb923c"
        />
        <path
          className="torch-flame-inner"
          d="M65 342 C56 332, 58 314, 65 298 C73 314, 74 331, 65 342 Z"
          fill="#fef08a"
        />
      </svg>

      {/* Subtle silhouette of distant temple pyramid */}
      <svg className="temple-horizon" viewBox="0 0 1440 260" preserveAspectRatio="none">
        <path
          d="M0 260 L0 190 L220 175 L340 120 L420 120 L440 90 L520 90 L540 60 L640 60 L660 28 L780 28 L800 60 L900 60 L920 90 L1000 90 L1020 120 L1100 120 L1220 175 L1440 190 L1440 260 Z"
          fill="#061010"
          opacity="0.72"
        />
      </svg>

      <canvas ref={canvasRef} className="temple-particles-canvas" />
    </div>
  );
}
