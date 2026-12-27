'use client';

import React, { useEffect, useRef, useState } from 'react';
import './seasons-trees.css';

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  freq: number;
  swayAmp: number;
  hue: 'amber' | 'gold' | 'teal';
}

interface SkyStar {
  xNorm: number;
  yNorm: number;
  radius: number;
  phase: number;
  freq: number;
  baseAlpha: number;
}

export type TreePlacement = 'calendar' | 'admin' | 'auth' | 'none';

const SUMMER_SPARKLES = [
  { left: '8%', bottom: '19%', size: 2.4, delay: '0.3s', color: '#5eead4' },
  { left: '22%', bottom: '16%', size: 2.2, delay: '1.4s', color: '#fde68a' },
  { left: '39%', bottom: '14%', size: 2.5, delay: '0.8s', color: '#5eead4' },
  { left: '57%', bottom: '16%', size: 2.3, delay: '2.0s', color: '#fbbf24' },
  { left: '74%', bottom: '20%', size: 2.6, delay: '0.6s', color: '#99f6e4' },
  { left: '89%', bottom: '22%', size: 2.4, delay: '1.7s', color: '#fde68a' },
];

const PALM_GLINTS = [
  { left: '46%', top: '16%', size: 3.2, delay: '0.4s', color: '#fde68a' },
  { left: '32%', top: '26%', size: 2.8, delay: '1.3s', color: '#5eead4' },
  { left: '62%', top: '24%', size: 3.0, delay: '2.1s', color: '#fbbf24' },
  { left: '52%', top: '34%', size: 2.6, delay: '0.9s', color: '#ffffff' },
  { left: '40%', top: '40%', size: 2.8, delay: '1.8s', color: '#99f6e4' },
];

/* ============================================================================
 *  WEBGL / GLSL ШЕЙДЕР ТЕПЛОЇ ЛІТНЬОЇ НОЧІ ТА МОРСЬКОГО ГОРИЗОНТУ
 * ========================================================================== */

const SUMMER_VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const SUMMER_FRAG = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;

const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

float hash21(vec2 p) {
  p = fract(p * vec2(129.4, 341.7));
  p += dot(p, p + 39.2);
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
    p = ROT * p * 2.03 + vec2(14.7, 25.9);
    amp *= 0.5;
  }
  return v;
}

float fbm4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = ROT * p * 2.02 + vec2(10.3, 21.7);
    amp *= 0.5;
  }
  return v;
}

float breezeRibbon(vec2 uv, float t, float angle, float stretchY, float scale, float speed, float seed) {
  float c = cos(angle);
  float s = sin(angle);
  vec2 dir = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);
  vec2 flow = vec2(dir.x - t * speed, dir.y * stretchY);

  vec2 q;
  q.x = fbm3(flow * scale + vec2(seed, seed * 1.37) + vec2(t * 0.014, -t * 0.009));
  q.y = fbm3(flow * scale + vec2(3.8 + seed, 1.9) + vec2(-t * 0.012, t * 0.015));

  float field = fbm4(vec2(flow.x * scale * 0.62, flow.y * scale * 1.25) + 1.45 * q);
  float wispy = smoothstep(0.42, 0.86, field);
  float env = smoothstep(0.28, 0.74, fbm3(dir * 0.48 + vec2(-t * speed * 0.25 + seed * 2.1, t * 0.01)));

  return wispy * env;
}

float bokehLayer(vec2 uv, float scale, float t, float speedY, float windX, float sizeBase, float softEdge, float seed) {
  vec2 p = uv * scale;
  p.y -= t * speedY;
  p.x += t * windX + sin(t * 0.16 + seed) * 0.28;

  vec2 gv = fract(p) - 0.5;
  vec2 id = floor(p);
  float h1 = hash21(id + seed);
  float h2 = hash21(id + seed + 18.4);
  float h3 = hash21(id + seed + 44.1);
  if (h3 < 0.58) return 0.0;

  vec2 offs = vec2(sin(t * (0.4 + h1) + h2 * 6.2831) * 0.16, cos(t * (0.35 + h2) + h1 * 6.2831) * 0.14);
  float d = length(gv - offs);
  float r = sizeBase * (0.55 + h2 * 0.68);
  float m = smoothstep(r + softEdge, r * 0.14, d);
  float pulse = 0.5 + 0.5 * sin(t * (0.85 + h1 * 1.35) + h3 * 6.2831);
  return m * pulse;
}

void main() {
  vec2 res = max(u_res, vec2(1.0));
  vec2 st = gl_FragCoord.xy / res;
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float t = u_time;

  // Теплий нічний індиго (#0C101D) з плавним переходом до неба
  vec3 col = mix(vec3(0.045, 0.056, 0.106), vec3(0.032, 0.048, 0.102), st.y);

  // Бурштиново-золотий відблиск заходу біля горизонту
  vec2 dHorizon = vec2(st.x - 0.42, st.y - 0.08) * vec2(0.95, 2.75);
  float horizonAmber = exp(-dot(dHorizon, dHorizon));

  // Бірюзово-морське місячне сяйво справа (біля пальми)
  vec2 dMoon = vec2(st.x - 0.86, st.y - 0.34) * vec2(1.75, 1.95);
  float moonTeal = exp(-dot(dMoon, dMoon));

  // Спокійний глибокий бірюзовий відблиск у верхньому лівому куті
  vec2 dTopLeft = vec2(st.x - 0.14, st.y - 0.86) * vec2(1.45, 2.1);
  float topTeal = exp(-dot(dTopLeft, dTopLeft));

  col += vec3(0.195, 0.098, 0.038) * horizonAmber * 0.52;
  col += vec3(0.032, 0.125, 0.132) * moonTeal * 0.56;
  col += vec3(0.022, 0.072, 0.108) * topTeal * 0.48;

  // Легкі стрічки теплого нічного бризу та хмар
  float b1 = breezeRibbon(uv, t, -0.07, 2.55, 0.96, 0.028, 2.3);
  float b2 = breezeRibbon(uv + vec2(0.3, -0.18), t, 0.09, 2.95, 1.32, -0.021, 6.8);

  float centerMask = mix(0.60, 1.0, smoothstep(0.0, 0.58, length((st - 0.5) * vec2(1.1, 1.4))));
  col += vec3(0.96, 0.72, 0.42) * b1 * 0.10 * centerMask;
  col += vec3(0.42, 0.84, 0.82) * b2 * 0.10 * centerMask;

  // Тонке мерехтіння прибою / води в нижній частині екрана
  float waterMask = smoothstep(0.32, 0.03, st.y);
  float waterFlow = fbm3(vec2(uv.x * 3.8 + t * 0.055, st.y * 28.0 - t * 0.12));
  float waterWave = smoothstep(0.46, 0.86, waterFlow) * waterMask;
  float shimmerPulse = 0.78 + 0.22 * sin(t * 1.1 + uv.x * 5.0);
  vec3 waterTint = mix(vec3(0.95, 0.72, 0.38), vec3(0.36, 0.88, 0.84), smoothstep(0.2, 0.85, st.x));
  col += waterTint * waterWave * 0.14 * shimmerPulse;

  // М'яке боке теплих іскор і літнього повітря
  float sparkFine = bokehLayer(uv, 15.0, t, 0.055, 0.09, 0.030, 0.034, 4.7);
  float sparkFar = bokehLayer(uv, 5.4, t, 0.032, 0.06, 0.078, 0.092, 12.9);

  col += vec3(1.0, 0.82, 0.48) * sparkFine * 0.24;
  col += vec3(0.48, 0.94, 0.88) * sparkFar * 0.12;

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

export function SummerBackground() {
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
      vertShader = compileShader(gl, gl.VERTEX_SHADER, SUMMER_VERT);
      fragShader = compileShader(gl, gl.FRAGMENT_SHADER, SUMMER_FRAG);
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
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
              gl.STATIC_DRAW
            );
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

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    glCanvas.addEventListener('webglcontextlost', onContextLost);
    glCanvas.addEventListener('webglcontextrestored', onContextRestored);

    const ctx = pCanvas.getContext('2d');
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
    const starCount = isMobileInit ? 20 : 38;
    const sparkCount = isMobileInit ? 11 : 20;

    const stars: SkyStar[] = Array.from({ length: starCount }, () => ({
      xNorm: Math.random(),
      yNorm: Math.random() * 0.58,
      radius: 0.65 + Math.random() * 1.15,
      phase: Math.random() * Math.PI * 2,
      freq: 0.6 + Math.random() * 1.5,
      baseAlpha: 0.25 + Math.random() * 0.45,
    }));

    const sparks: EmberSpark[] = Array.from({ length: sparkCount }, (_, i) => {
      const mod = i % 3;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 14 + 4,
        vy: -8 - Math.random() * 12,
        radius: 1.5 + Math.random() * 2.3,
        phase: Math.random() * Math.PI * 2,
        freq: 0.75 + Math.random() * 1.35,
        swayAmp: 6 + Math.random() * 10,
        hue: mod === 0 ? 'amber' : mod === 1 ? 'gold' : 'teal',
      };
    });

    const renderFrame = (timeSec: number, dt: number) => {
      if (gl && program && !contextLost) {
        gl.useProgram(program);
        gl.uniform2f(uResLoc, glCanvas.width, glCanvas.height);
        gl.uniform1f(uTimeLoc, timeSec);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);

        // Тонкі мерехтливі зірки у верхній половині неба
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(timeSec * s.freq + s.phase);
          ctx.fillStyle = `rgba(226, 244, 255, ${s.baseAlpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(s.xNorm * width, s.yNorm * height, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Теплі бурштинові/бірюзові іскри й світлячки
        for (const sp of sparks) {
          sp.x += (sp.vx + Math.sin(timeSec * 0.55 + sp.phase) * sp.swayAmp) * dt;
          sp.y += (sp.vy + Math.cos(timeSec * 0.45 + sp.phase) * 3.5) * dt;

          if (sp.y < -14) {
            sp.y = height + 14;
            sp.x = Math.random() * width;
          }
          if (sp.x < -14) sp.x = width + 14;
          else if (sp.x > width + 14) sp.x = -14;

          const glow = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(timeSec * sp.freq + sp.phase));
          const rgb =
            sp.hue === 'amber'
              ? '251, 191, 36'
              : sp.hue === 'gold'
              ? '254, 240, 138'
              : '94, 234, 212';

          const outerR = sp.radius * 5.2;
          const grad = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, outerR);
          grad.addColorStop(0, `rgba(${rgb}, ${0.88 * glow})`);
          grad.addColorStop(0.35, `rgba(${rgb}, ${0.28 * glow})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, outerR, 0, Math.PI * 2);
          ctx.fill();
        }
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
    <>
      <style>{`
        @keyframes summer-twinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.82); }
          50% { opacity: 1; transform: scale(1.22); }
        }
        @keyframes summer-aura-breathe {
          0%, 100% { opacity: 0.6; transform: scale(0.96); }
          50% { opacity: 0.9; transform: scale(1.04); }
        }
        .summer-dot-twinkle {
          animation: summer-twinkle 3.4s ease-in-out infinite;
        }
        .summer-palm-aura {
          animation: summer-aura-breathe 5.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .summer-dot-twinkle,
          .summer-palm-aura {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0C101D]"
      >
        <canvas ref={glCanvasRef} className="block w-full h-full" />
        <canvas ref={particleCanvasRef} className="absolute inset-0 block w-full h-full" />
      </div>
    </>
  );
}

/* ============================================================================
 *  НІЧНА ДЮНА / БЕРЕГ + ПАЛЬМА (WebP + плавна поява)
 * ========================================================================== */

export function SummerShoreBank({
  treePlacement = 'calendar',
}: {
  treePlacement?: TreePlacement;
}) {
  const [palmLoaded, setPalmLoaded] = useState(false);
  const [shoreLoaded, setShoreLoaded] = useState(false);
  const palmImgRef = useRef<HTMLImageElement | null>(null);

  const isAuth = treePlacement === 'auth';
  const showPalm = treePlacement !== 'none';

  useEffect(() => {
    if (palmImgRef.current?.complete && palmImgRef.current.naturalWidth > 0) {
      setPalmLoaded(true);
    }
  }, [treePlacement]);

  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 z-10 overflow-visible"
      style={{ bottom: 'clamp(0px, calc(42px - 2.2vw), 42px)' }}
    >
      <div className="relative w-full aspect-[21/9]">
        {/* Пара пальм перед морем на піску (z-index: 15 у seasons-trees.css), але під UI */}
        {showPalm && (
          <div
            className={`season-tree-slot season-tree-slot--summer ${
              isAuth ? 'season-tree-slot--summer-auth hidden lg:block' : 'hidden xl:block'
            }`}
          >
            <div
              className="summer-palm-aura absolute inset-[6%_10%_14%_10%] rounded-full blur-[30px]"
              style={{
                background:
                  'radial-gradient(ellipse 56% 62% at 50% 52%, rgba(251, 191, 36, 0.18) 0%, rgba(94, 234, 212, 0.12) 56%, transparent 80%)',
              }}
            />
            {/* М'яка тінь на піску під основою стовбурів */}
            <div
              className="pointer-events-none absolute left-[38%] right-[12%] bottom-[1%] h-[6%] rounded-full blur-[14px] z-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(6, 12, 24, 0.55) 0%, transparent 75%)',
              }}
            />
            <img
              ref={palmImgRef}
              src="/seasons/q3-palm.webp"
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              onLoad={() => setPalmLoaded(true)}
              className={`relative z-10 w-full h-full object-contain object-bottom block select-none transition-opacity duration-700 ${
                palmLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                WebkitMaskImage: 'linear-gradient(to top, transparent 2%, black 12%)',
                maskImage: 'linear-gradient(to top, transparent 2%, black 12%)',
              }}
            />
            {palmLoaded &&
              PALM_GLINTS.map((sp, i) => (
                <span
                  key={i}
                  className="summer-dot-twinkle absolute z-20 rounded-full"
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
        )}

        {/* overflow-hidden не дає нижньому краю берега вилізти за межі футера */}
        <div className="absolute inset-0 z-10 overflow-hidden">
          <img
            src="/seasons/q3-shore.webp"
            alt=""
            loading="eager"
            decoding="async"
            draggable={false}
            onLoad={() => setShoreLoaded(true)}
            className={`w-full h-full object-contain object-bottom block select-none transition-opacity duration-700 ${
              shoreLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              filter: 'drop-shadow(0 -6px 18px rgba(94, 234, 212, 0.16))',
            }}
          />
        </div>

        {shoreLoaded &&
          SUMMER_SPARKLES.map((s, idx) => (
            <span
              key={idx}
              className="summer-dot-twinkle absolute z-20 rounded-full"
              style={{
                left: s.left,
                bottom: s.bottom,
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
  );
}