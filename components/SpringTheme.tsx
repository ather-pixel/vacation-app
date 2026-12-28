'use client';

import { useEffect, useRef, useState } from 'react';
import './seasons-trees.css';

interface Petal {
  x: number;
  y: number;
  size: number;
  variant: 0 | 1 | 2;
  speedX: number;
  speedY: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  opacity: number;
  rot: number;
  rotSpeed: number;
  tilt: number;
  tiltSpeed: number;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  freq: number;
  hue: 'mint' | 'warm';
}

export type TreePlacement = 'calendar' | 'admin' | 'auth' | 'none';

const SPRING_SPARKLES = [
  { left: '12%', bottom: '22%', size: 2.6, delay: '0.4s', color: '#fde68a' },
  { left: '28%', bottom: '18%', size: 2.2, delay: '1.5s', color: '#a7f3d0' },
  { left: '48%', bottom: '15%', size: 2.4, delay: '0.9s', color: '#fbcfe8' },
  { left: '66%', bottom: '20%', size: 2.8, delay: '2.1s', color: '#fde68a' },
  { left: '84%', bottom: '24%', size: 2.5, delay: '0.7s', color: '#a7f3d0' },
];

const TREE_BLOOMS = [
  { left: '46%', top: '18%', size: 3.5, delay: '0.3s', color: '#fbcfe8' },
  { left: '34%', top: '32%', size: 3, delay: '1.2s', color: '#f9a8d4' },
  { left: '58%', top: '28%', size: 3.2, delay: '2.0s', color: '#ffffff' },
  { left: '42%', top: '46%', size: 2.8, delay: '0.8s', color: '#fde68a' },
  { left: '64%', top: '44%', size: 3.2, delay: '1.7s', color: '#fbcfe8' },
];

/* ============================================================================
-  WEBGL / GLSL ШЕЙДЕР ВЕСНЯНОГО РАНКОВОГО ТУМАНУ
- ========================================================================== */

const SPRING_VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const SPRING_FRAG = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;

const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm3(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * vnoise(p);
    p = ROT * p * 2.03 + vec2(13.1, 29.3);
    amp *= 0.5;
  }
  return v;
}

float fbm4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = ROT * p * 2.01 + vec2(9.7, 23.1);
    amp *= 0.5;
  }
  return v;
}

float mistRibbon(vec2 uv, float t, float angle, float stretchY, float scale, float speed, float seed) {
  float c = cos(angle);
  float s = sin(angle);
  vec2 dir = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);
  vec2 flow = vec2(dir.x - t * speed, dir.y * stretchY);

  vec2 q;
  q.x = fbm3(flow * scale + vec2(seed, seed * 1.4) + vec2(t * 0.018, -t * 0.012));
  q.y = fbm3(flow * scale + vec2(4.1 + seed, 2.3) + vec2(-t * 0.016, t * 0.02));

  float field = fbm4(vec2(flow.x * scale * 0.65, flow.y * scale * 1.15) + 1.5 * q);
  float wispy = smoothstep(0.38, 0.84, field);
  float env = smoothstep(0.28, 0.72, fbm3(dir * 0.52 + vec2(-t * speed * 0.3 + seed * 2.2, t * 0.012)));

  return wispy * env;
}

float bokehLayer(vec2 uv, float scale, float t, float speedY, float windX, float sizeBase, float softEdge, float seed) {
  vec2 p = uv * scale;
  p.y -= t * speedY;
  p.x -= t * windX + sin(t * 0.18 + seed) * 0.35;

  vec2 gv = fract(p) - 0.5;
  vec2 id = floor(p);
  float h1 = hash21(id + seed);
  float h2 = hash21(id + seed + 17.3);
  float h3 = hash21(id + seed + 41.7);
  if (h3 < 0.52) return 0.0;

  vec2 offs = vec2(sin(t * (0.45 + h1) + h2 * 6.2831) * 0.18, cos(t * (0.4 + h2) + h1 * 6.2831) * 0.15);
  float d = length(gv - offs);
  float r = sizeBase * (0.55 + h2 * 0.7);
  float m = smoothstep(r + softEdge, r * 0.15, d);
  float pulse = 0.55 + 0.45 * sin(t * (0.9 + h1 * 1.4) + h3 * 6.2831);
  return m * pulse;
}

void main() {
  vec2 res = max(u_res, vec2(1.0));
  vec2 st = gl_FragCoord.xy / res;
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float t = u_time;

  // Глибокий нічний графіт із легким смарагдовим відтінком
  vec3 col = mix(vec3(0.032, 0.056, 0.068), vec3(0.048, 0.088, 0.098), st.y);

  // М'ятне сяйво зверху, ніжно-рожевий відблиск справа (біля сакури), теплий акцент зліва
  float topMint = exp(-dot(vec2(st.x - 0.5, st.y - 1.05) * vec2(1.3, 2.2), vec2(st.x - 0.5, st.y - 1.05) * vec2(1.3, 2.2)));
  float rightBlossom = exp(-dot(vec2(st.x - 0.88, st.y - 0.30) * vec2(1.8, 2.0), vec2(st.x - 0.88, st.y - 0.30) * vec2(1.8, 2.0)));
  float leftDew = exp(-dot(vec2(st.x - 0.10, st.y - 0.24) * vec2(2.0, 2.2), vec2(st.x - 0.10, st.y - 0.24) * vec2(2.0, 2.2)));

  col += vec3(0.035, 0.115, 0.095) * topMint * 0.65;
  col += vec3(0.145, 0.065, 0.105) * rightBlossom * 0.42;
  col += vec3(0.03, 0.095, 0.08) * leftDew * 0.45;

  // Повільні стрічки ранкового туману
  float m1 = mistRibbon(uv, t, -0.18, 2.4, 1.05, 0.032, 1.1);
  float m2 = mistRibbon(uv + vec2(0.35, -0.15), t, 0.12, 2.8, 1.35, -0.025, 5.4);

  float centerMask = mix(0.62, 1.0, smoothstep(0.0, 0.58, length((st - 0.5) * vec2(1.1, 1.4))));
  col += vec3(0.56, 0.88, 0.78) * m1 * 0.15 * centerMask;
  col += vec3(0.86, 0.72, 0.80) * m2 * 0.09 * centerMask;

  // Мерехтливе боке роси та весняного пилку
  float dewFine = bokehLayer(uv, 16.0, t, 0.06, 0.12, 0.032, 0.036, 3.2);
  float dewFar = bokehLayer(uv, 5.2, t, 0.04, 0.08, 0.082, 0.095, 11.4);

  col += vec3(0.75, 0.98, 0.88) * dewFine * 0.26;
  col += vec3(0.98, 0.84, 0.90) * dewFar * 0.12;

  float vig = 1.0 - smoothstep(0.58, 1.28, length(st - 0.5) * 1.15);
  col *= mix(0.84, 1.0, max(vig, 0.0));

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createPetalSprite(variant: 0 | 1 | 2): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;

  g.translate(size / 2, size / 2);
  const grad = g.createRadialGradient(-4, -6, 2, 0, 0, 18);
  if (variant === 0) {
    grad.addColorStop(0, 'rgba(255, 241, 242, 0.95)');
    grad.addColorStop(0.55, 'rgba(251, 207, 232, 0.88)');
    grad.addColorStop(1, 'rgba(244, 114, 182, 0.55)');
  } else if (variant === 1) {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.6, 'rgba(249, 168, 212, 0.85)');
    grad.addColorStop(1, 'rgba(236, 72, 153, 0.45)');
  } else {
    grad.addColorStop(0, 'rgba(236, 253, 245, 0.92)');
    grad.addColorStop(0.6, 'rgba(167, 243, 208, 0.82)');
    grad.addColorStop(1, 'rgba(52, 211, 153, 0.4)');
  }

  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, 14);
  g.bezierCurveTo(-12, 6, -13, -8, -4, -14);
  g.quadraticCurveTo(0, -10, 4, -14);
  g.bezierCurveTo(13, -8, 12, 6, 0, 14);
  g.closePath();
  g.fill();

  return c;
}

export function SpringBackground() {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glCanvas = glCanvasRef.current;
    const pCanvas = particleCanvasRef.current;
    if (!glCanvas || !pCanvas) return;

    const gl = glCanvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    });

    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let vertShader: WebGLShader | null = null;
    let fragShader: WebGLShader | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let contextLost = false;

    if (gl) {
      vertShader = compileShader(gl, gl.VERTEX_SHADER, SPRING_VERT);
      fragShader = compileShader(gl, gl.FRAGMENT_SHADER, SPRING_FRAG);
      if (vertShader && fragShader) {
        const prog = gl.createProgram();
        if (prog) {
          gl.attachShader(prog, vertShader);
          gl.attachShader(prog, fragShader);
          gl.linkProgram(prog);
          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            program = prog;
            gl.useProgram(program);
            buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
            const posLoc = gl.getAttribLocation(program, 'a_pos');
            gl.enableVertexAttribArray(posLoc);
            gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
            uResLoc = gl.getUniformLocation(program, 'u_res');
            uTimeLoc = gl.getUniformLocation(program, 'u_time');
          } else {
            gl.deleteProgram(prog);
          }
        }
      }
    }

    const onContextLost = (e: Event) => { e.preventDefault(); contextLost = true; };
    const onContextRestored = () => { contextLost = false; };
    glCanvas.addEventListener('webglcontextlost', onContextLost);
    glCanvas.addEventListener('webglcontextrestored', onContextRestored);

    const ctx = pCanvas.getContext('2d');
    const sprites = [createPetalSprite(0), createPetalSprite(1), createPetalSprite(2)];

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const isMobile = width < 768;
      const glScale = isMobile ? 0.5 : 0.68;

      glCanvas.width = Math.max(1, Math.floor(width * glScale));
      glCanvas.height = Math.max(1, Math.floor(height * glScale));
      glCanvas.style.width = `${width}px`;
      glCanvas.style.height = `${height}px`;
      if (gl && !contextLost) gl.viewport(0, 0, glCanvas.width, glCanvas.height);

      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
        pCanvas.width = Math.floor(width * dpr);
        pCanvas.height = Math.floor(height * dpr);
        pCanvas.style.width = `${width}px`;
        pCanvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();

    const isMobileInit = width < 768;
    const petalCount = isMobileInit ? 10 : 18;
    const fireflyCount = isMobileInit ? 8 : 14;

    const petals: Petal[] = Array.from({ length: petalCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 11 + Math.random() * 11,
      variant: (i % 3) as 0 | 1 | 2,
      speedX: 12 + Math.random() * 18,
      speedY: 16 + Math.random() * 20,
      swayFreq: 0.5 + Math.random() * 0.7,
      swayAmp: 16 + Math.random() * 22,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.35 + Math.random() * 0.35,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.1,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 0.9 + Math.random() * 1.1,
    }));

    const fireflies: Firefly[] = Array.from({ length: fireflyCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 12,
      vy: -6 - Math.random() * 8,
      radius: 1.8 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      freq: 0.8 + Math.random() * 1.2,
      hue: i % 2 === 0 ? 'warm' : 'mint',
    }));

    const renderFrame = (timeSec: number, dt: number) => {
      if (gl && program && !contextLost) {
        gl.useProgram(program);
        gl.uniform2f(uResLoc, glCanvas.width, glCanvas.height);
        gl.uniform1f(uTimeLoc, timeSec);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);

        for (const p of petals) {
          const sway = Math.sin(timeSec * p.swayFreq + p.phase) * p.swayAmp;
          p.x += (p.speedX + sway * 0.45) * dt;
          p.y += p.speedY * dt;
          p.rot += p.rotSpeed * dt;
          p.tilt += p.tiltSpeed * dt;

          if (p.y > height + p.size) { p.y = -p.size; p.x = Math.random() * width; }
          if (p.x > width + p.size) p.x = -p.size;

          const scaleX = 0.45 + 0.55 * Math.abs(Math.cos(p.tilt));
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(scaleX, 1);
          ctx.drawImage(sprites[p.variant], -p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        }

        for (const f of fireflies) {
          f.x += (f.vx + Math.sin(timeSec * 0.6 + f.phase) * 6) * dt;
          f.y += (f.vy + Math.cos(timeSec * 0.5 + f.phase) * 4) * dt;
          if (f.y < -12) { f.y = height + 12; f.x = Math.random() * width; }
          if (f.x < -12) f.x = width + 12;
          if (f.x > width + 12) f.x = -12;

          const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(timeSec * f.freq + f.phase));
          const color = f.hue === 'warm' ? '254, 240, 138' : '167, 243, 208';
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 5.5);
          grad.addColorStop(0, `rgba(${color}, ${0.85 * glow})`);
          grad.addColorStop(0.35, `rgba(${color}, ${0.32 * glow})`);
          grad.addColorStop(1, `rgba(${color}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius * 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    };

    const handleResize = () => {
      resize();
      if (prefersReduced) renderFrame(10.0, 0);
    };
    window.addEventListener('resize', handleResize);

    if (prefersReduced) {
      renderFrame(10.0, 0);
      return () => {
        window.removeEventListener('resize', handleResize);
        glCanvas.removeEventListener('webglcontextlost', onContextLost);
        glCanvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (gl) {
          if (buffer) gl.deleteBuffer(buffer);
          if (program) gl.deleteProgram(program);
          if (vertShader) gl.deleteShader(vertShader);
          if (fragShader) gl.deleteShader(fragShader);
        }
      };
    }

    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const tick = (now: number) => {
      if (!document.hidden) {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        renderFrame((now - startTs) / 1000 + 6.0, dt);
      }
      lastTs = now;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      glCanvas.removeEventListener('webglcontextlost', onContextLost);
      glCanvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (gl) {
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
        if (vertShader) gl.deleteShader(vertShader);
        if (fragShader) gl.deleteShader(fragShader);
      }
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B1218]">
      <canvas ref={glCanvasRef} className="block w-full h-full" />
      <canvas ref={particleCanvasRef} className="absolute inset-0 block w-full h-full" />
    </div>
  );
}

export function SpringHillBank({
  treePlacement = 'calendar',
}: {
  treePlacement?: TreePlacement;
}) {
  const [treeLoaded, setTreeLoaded] = useState(false);
  const [bankLoaded, setBankLoaded] = useState(false);
  const treeImgRef = useRef<HTMLImageElement | null>(null);
  const bankImgRef = useRef<HTMLImageElement | null>(null);

  const isAuth = treePlacement === 'auth';
  const showTree = treePlacement !== 'none';

  useEffect(() => {
    if (treeImgRef.current?.complete && treeImgRef.current.naturalWidth > 0) {
      setTreeLoaded(true);
    }
    if (bankImgRef.current?.complete && bankImgRef.current.naturalWidth > 0) {
      setBankLoaded(true);
    }
  }, [treePlacement]);

  return (
    <>
      <style>{`
        @keyframes spring-twinkle {
          0%, 100% { opacity: 0.28; transform: scale(0.82); }
          50% { opacity: 1; transform: scale(1.22); }
        }
        .spring-dot-twinkle {
          animation: spring-twinkle 3.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .spring-dot-twinkle {
            animation: none !important;
          }
        }
      `}</style>

      {/* Жорстко прив'язаний до верхнього краю футера (2px захід під z-30 прибирає щілину при будь-якому масштабі) */}
      <div
        className="pointer-events-none select-none absolute inset-x-0 z-10 overflow-visible"
        style={{ bottom: 'calc(100% - 2px)' }}
      >
        <div className="relative w-full aspect-[21/9]">
          {/* Сакура закріплена на пагорбі (z-0), позаду трави (z-10) і карток (z-20) */}
          {showTree && (
            <div
              className={`season-tree-slot season-tree-slot--spring ${
                isAuth ? 'season-tree-slot--spring-auth hidden lg:block' : 'hidden xl:block'
              }`}
            >
              {/* overflow-hidden тримає нижню межу дерева на bottom: 0 без скролу під футером */}
              <div className="relative w-full h-full overflow-hidden">
                <div className="relative w-full h-full translate-y-[4.3%]">
                  <div
                    className="absolute inset-[8%_8%_14%_8%] rounded-full blur-[30px]"
                    style={{
                      background:
                        'radial-gradient(ellipse 55% 60% at 50% 54%, rgba(251, 207, 232, 0.22) 0%, rgba(167, 243, 208, 0.12) 55%, transparent 80%)',
                    }}
                  />
                  <img
                    ref={treeImgRef}
                    src="/seasons/q2-tree.webp"
                    alt=""
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    onLoad={() => setTreeLoaded(true)}
                    className={`relative z-10 w-full h-full object-contain object-bottom block select-none transition-opacity duration-700 ${
                      treeLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{
                      WebkitMaskImage: 'linear-gradient(to top, transparent 0%, black 11%)',
                      maskImage: 'linear-gradient(to top, transparent 0%, black 11%)',
                    }}
                  />
                  {treeLoaded &&
                    TREE_BLOOMS.map((sp, i) => (
                      <span
                        key={i}
                        className="spring-dot-twinkle absolute z-20 rounded-full"
                        style={{
                          left: sp.left,
                          top: sp.top,
                          width: sp.size,
                          height: sp.size,
                          backgroundColor: sp.color,
                          animationDelay: sp.delay,
                          boxShadow: `0 0 8px ${sp.color}`,
                        }}
                      />
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* overflow-hidden обрізає зміщений униз край q2-hill.webp, а градієнт плавно зводить траву в #060c10 футера */}
          <div className="absolute inset-0 z-10 overflow-hidden">
            <img
              ref={bankImgRef}
              src="/seasons/q2-hill.webp"
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              onLoad={() => setBankLoaded(true)}
              className={`w-full h-full object-contain object-bottom block select-none translate-y-[33%] transition-opacity duration-700 ${
                bankLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                filter: 'drop-shadow(0 -6px 18px rgba(167, 243, 208, 0.18))',
              }}
            />
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-[14%] min-h-[44px] max-h-[96px] bg-gradient-to-t from-[#060c10] via-[#060c10]/60 to-transparent transition-opacity duration-700 ${
                bankLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>

          {bankLoaded &&
            SPRING_SPARKLES.map((s, idx) => (
              <span
                key={idx}
                className="spring-dot-twinkle absolute z-20 rounded-full"
                style={{
                  left: s.left,
                  bottom: `calc(${s.bottom} - 7%)`,
                  width: s.size,
                  height: s.size,
                  backgroundColor: s.color,
                  animationDelay: s.delay,
                  boxShadow: `0 0 7px ${s.color}`,
                }}
              />
            ))}
        </div>
      </div>
    </>
  );
}