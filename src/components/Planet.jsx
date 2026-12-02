import { useEffect, useRef, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';

// The FORGE KG planet: a textured Earth projected onto a sphere per frame (Canvas 2D, no WebGL),
// with an atmosphere, two orbital rings and satellites. Drag to spin; it keeps a little inertia.
// Rendering pauses off-screen, in hidden tabs, when paused, and for prefers-reduced-motion.
const W = 800, H = 760, CX = 400, CY = 380, R = 232;

export default function Planet() {
  const canvas = useRef(null);
  const state = useRef({ rotation: 0.35, velocity: 0, dragging: false });
  const [paused, setPaused] = useState(false);
  const { t } = useStudio();

  useEffect(() => {
    const element = canvas.current;
    const ctx = element.getContext('2d');
    if (!ctx) return undefined;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const s = state.current;
    let disposed = false, frame = 0, visible = true, last = 0, texture = null, scale = 1;

    // Offscreen sphere buffer. Resolution scales with the drawn size to stay crisp but cheap.
    const sphere = document.createElement('canvas');
    const sphereCtx = sphere.getContext('2d');
    let size = 0, pixels = null, coords = null;
    function buildSphere(target) {
      size = Math.max(160, Math.min(440, Math.round(target)));
      sphere.width = sphere.height = size;
      pixels = sphereCtx.createImageData(size, size);
      const list = [];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const nx = (x + 0.5 - size / 2) / (size / 2), ny = (y + 0.5 - size / 2) / (size / 2);
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const nz = Math.sqrt(1 - d);
        // Light from the upper left; a soft cyan rim on the edge.
        const light = Math.max(0.1, -0.45 * nx - 0.35 * ny + 0.82 * nz);
        list.push((y * size + x) * 4, Math.atan2(nx, nz), Math.asin(ny), light, Math.pow(1 - nz, 2.6));
      }
      coords = new Float32Array(list);
    }

    function resize() {
      const bounds = element.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(bounds.width * ratio));
      element.width = width;
      element.height = Math.round(width * H / W);
      scale = width / W;
      buildSphere(R * 2 * scale * 0.85);
      redraw();
    }

    const stars = Array.from({ length: 110 }, (_, i) => ({
      x: (i * 137.508) % W, y: (i * 83.23 + 40) % H, r: i % 11 === 0 ? 1.6 : 0.7, p: i * 1.7,
    }));

    function ring(front, tilt, rx, ry, color, width, glow) {
      ctx.save();
      ctx.translate(CX, CY); ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.shadowColor = '#2ee6ff'; ctx.shadowBlur = glow;
      ctx.stroke();
      ctx.restore();
    }

    function satellite(angle, tilt, rx, ry, front, radius, color) {
      const sin = Math.sin(angle);
      if ((sin >= 0) !== front) return;
      const x = Math.cos(angle) * rx, y = sin * ry;
      const px = CX + x * Math.cos(tilt) - y * Math.sin(tilt);
      const py = CY + x * Math.sin(tilt) + y * Math.cos(tilt);
      ctx.save();
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function paintSphere() {
      const { data, width, height } = texture;
      const out = pixels.data, rot = s.rotation;
      for (let i = 0; i < coords.length; i += 5) {
        const p = coords[i], lon = coords[i + 1], lat = coords[i + 2], light = coords[i + 3], rim = coords[i + 4];
        const u = ((lon / (Math.PI * 2) + rot) % 1 + 1) % 1;
        const tx = (u * (width - 1)) | 0, ty = ((lat / Math.PI + 0.5) * (height - 1)) | 0;
        const k = (ty * width + tx) * 4;
        // Brand grade: cool down the texture toward teal / cyan.
        out[p] = Math.min(255, data[k] * light * 0.62 + rim * 30);
        out[p + 1] = Math.min(255, data[k + 1] * light * 0.98 + rim * 150 + 6);
        out[p + 2] = Math.min(255, data[k + 2] * light * 1.18 + rim * 175 + 22);
        out[p + 3] = 255;
      }
      sphereCtx.putImageData(pixels, 0, 0);
    }

    function draw(now = 0, still = false) {
      frame = 0;
      if (disposed) return;
      const animate = !still && !paused && !motion.matches;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      if (!s.dragging) {
        s.velocity *= 0.94;
        if (animate) s.rotation += dt * 0.00005 + s.velocity;
        else s.rotation += s.velocity;
      }
      const time = now * 0.001;

      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Atmosphere halo
      const halo = ctx.createRadialGradient(CX, CY, R * 0.6, CX, CY, R * 1.55);
      halo.addColorStop(0, 'rgba(20,150,190,0.38)');
      halo.addColorStop(0.45, 'rgba(18,120,160,0.16)');
      halo.addColorStop(1, 'rgba(10,60,90,0)');
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

      // Stars
      for (const star of stars) {
        ctx.globalAlpha = 0.25 + 0.45 * (1 + Math.sin(time * 1.3 + star.p)) / 2;
        ctx.fillStyle = star.r > 1 ? '#e6fffb' : '#9fe7f0';
        ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      const a1 = time * 0.55, a2 = -time * 0.38 + 2, a3 = time * 0.8 + 4;
      ring(false, -0.42, 360, 96, 'rgba(56,180,230,0.55)', 2, 14);
      ring(false, 0.5, 300, 62, 'rgba(120,240,230,0.28)', 1.2, 8);
      satellite(a1, -0.42, 360, 96, false, 3.2, '#c9fbff');
      satellite(a2, 0.5, 300, 62, false, 2.4, '#7df0e0');

      // Globe base + glow
      ctx.save();
      const base = ctx.createRadialGradient(CX - 80, CY - 90, 30, CX, CY, R);
      base.addColorStop(0, '#2b8aa0'); base.addColorStop(0.7, '#07405a'); base.addColorStop(1, '#021420');
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.fillStyle = base; ctx.shadowColor = '#1ed8ff'; ctx.shadowBlur = 46; ctx.fill();
      ctx.restore();

      if (texture) {
        paintSphere();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(sphere, CX - R, CY - R, R * 2, R * 2);
      }

      // Graticule
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip();
      ctx.translate(CX, CY);
      ctx.strokeStyle = 'rgba(160,250,245,0.13)'; ctx.lineWidth = 0.8;
      for (let i = -3; i <= 3; i++) {
        const y = i * 58;
        ctx.beginPath(); ctx.ellipse(0, y, Math.sqrt(R * R - y * y), 18, 0, 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.abs(Math.sin(s.rotation * Math.PI * 2 + i * Math.PI / 6)) * R + 0.1, R, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Night-side shade for depth
      const shade = ctx.createRadialGradient(-R * 0.45, -R * 0.4, R * 0.2, 0, 0, R * 1.05);
      shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.75, 'rgba(1,12,22,0.15)'); shade.addColorStop(1, 'rgba(1,10,18,0.6)');
      ctx.fillStyle = shade; ctx.fillRect(-R, -R, R * 2, R * 2);
      ctx.restore();

      // Rim light
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, R + 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(150,250,255,0.85)'; ctx.lineWidth = 1.6; ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 22; ctx.stroke();
      ctx.restore();

      ring(true, -0.42, 360, 96, '#7ff3ff', 3.4, 22);
      ring(true, 0.5, 300, 62, 'rgba(160,255,240,0.55)', 1.4, 10);
      satellite(a1, -0.42, 360, 96, true, 3.6, '#e9feff');
      satellite(a2, 0.5, 300, 62, true, 2.8, '#9ff7e8');
      satellite(a3, -0.42, 360, 96, true, 2.2, '#5fd6ff');
      satellite(a3, -0.42, 360, 96, false, 2.2, '#5fd6ff');

      if ((animate || Math.abs(s.velocity) > 0.00002 || s.dragging) && visible && !document.hidden) {
        frame = requestAnimationFrame(draw);
      }
    }

    function redraw() {
      cancelAnimationFrame(frame); frame = 0;
      draw(performance.now(), true);
      sync();
    }

    function sync() {
      cancelAnimationFrame(frame); frame = 0; last = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    }

    // Drag to rotate
    let lastX = 0, lastT = 0;
    function down(event) {
      s.dragging = true; s.velocity = 0; lastX = event.clientX; lastT = performance.now();
      element.setPointerCapture?.(event.pointerId);
      sync();
    }
    function move(event) {
      if (!s.dragging) return;
      const dx = event.clientX - lastX, nowT = performance.now();
      const delta = -dx / (element.getBoundingClientRect().width * 1.6);
      s.rotation += delta;
      s.velocity = delta / Math.max(1, (nowT - lastT) / 16);
      lastX = event.clientX; lastT = nowT;
    }
    function up() { s.dragging = false; sync(); }
    function key(event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        s.velocity += event.key === 'ArrowLeft' ? 0.004 : -0.004;
        sync();
      }
    }

    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (disposed) return;
      const map = document.createElement('canvas'); map.width = 1024; map.height = 512;
      const mapCtx = map.getContext('2d', { willReadFrequently: true });
      mapCtx.drawImage(image, 0, 0, 1024, 512);
      texture = mapCtx.getImageData(0, 0, 1024, 512);
      redraw();
    };
    image.src = 'assets/earth-day.webp';

    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const sizeObserver = new ResizeObserver(resize);
    observer.observe(element); sizeObserver.observe(element);
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    resize();
    return () => {
      disposed = true; cancelAnimationFrame(frame);
      observer.disconnect(); sizeObserver.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      image.onload = null;
    };
  }, [paused]);

  return (
    <div className="planet">
      <p className="planet-manifest" aria-hidden="true">DEVELOP <i>•</i> CREATE <i>•</i> SOLVE</p>
      <canvas ref={canvas} width={W} height={H} role="img" tabIndex={0} aria-label={t.hero.planet} />
      <div className="planet-brand" aria-hidden="true">
        <b>FORGE <em>KG</em></b>
        <span>GLOBAL TECH COMMUNITY</span>
      </div>
      <button className="planet-toggle" type="button" aria-pressed={paused}
        aria-label={paused ? t.hero.resume : t.hero.pause} title={paused ? t.hero.resume : t.hero.pause}
        onClick={() => setPaused(value => !value)}>
        {paused
          ? <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5-13-7.5Z" /></svg>
          : <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>}
      </button>
    </div>
  );
}
