'use client';

import React, { useEffect, useId, useRef, useState } from 'react';

/* ============================================================================
 *  ТИПИ
 * ========================================================================== */

interface CrystalFlake {
  x: number;
  y: number;
  size: number;
  variant: 0 | 1 | 2;
  blurred: boolean;
  speedX: number;
  speedY: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  opacity: number;
  rot: number;
  rotSpeed: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
  rotSpeed: number;
  isStar: boolean;
}

interface TreeSparkle {
  left: string;
  top: string;
  size: number;
  delay: string;
  color: string;
}

export type TreePlacement = 'calendar' | 'admin' | 'auth' | 'none';

const TREE_SPARKLES: TreeSparkle[] = [
  { left: '50%', top: '13%', size: 4, delay: '0.2s', color: '#e0f2fe' },
  { left: '42%', top: '28%', size: 3, delay: '1.1s', color: '#67e8f9' },
  { left: '58%', top: '34%', size: 3.5, delay: '2.0s', color: '#ffffff' },
  { left: '36%', top: '46%', size: 3, delay: '0.7s', color: '#d8b4fe' },
  { left: '63%', top: '52%', size: 3.5, delay: '1.7s', color: '#a5f3fc' },
  { left: '29%', top: '64%', size: 3, delay: '2.6s', color: '#f0abfc' },
  { left: '70%', top: '68%', size: 3, delay: '0.4s', color: '#e0f2fe' },
  { left: '45%', top: '74%', size: 3.5, delay: '1.4s', color: '#ffffff' },
  { left: '60%', top: '80%', size: 3, delay: '2.2s', color: '#c084fc' },
  { left: '20%', top: '83%', size: 2.8, delay: '0.9s', color: '#bae6fd' },
];

const SNOW_SPARKLES = [
  { left: '6%', bottom: '20%', size: 2.2, delay: '0.4s' },
  { left: '16%', bottom: '18%', size: 2.0, delay: '1.7s' },
  { left: '34%', bottom: '15%', size: 2.4, delay: '0.9s' },
  { left: '52%', bottom: '12%', size: 2.2, delay: '2.1s' },
  { left: '70%', bottom: '18%', size: 2.5, delay: '0.6s' },
  { left: '80%', bottom: '26%', size: 2.8, delay: '1.3s' },
  { left: '88%', bottom: '23%', size: 2.4, delay: '2.5s' },
  { left: '94%', bottom: '24%', size: 2.6, delay: '0.2s' },
];

/* Глобальний сигнал для салюту й підсилення хуртовини при кліку на ялинку */
function emitTreeBurst(x: number, y: number) {
  window.dispatchEvent(new CustomEvent('winter-tree-burst', { detail: { x, y } }));
}

/* ============================================================================
 *  WEBGL / GLSL ШЕЙДЕР ШОВКОВИСТОЇ ЗАВІРЮХИ (domain-warped FBM + boost)
 * ========================================================================== */

const BLIZZARD_VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const BLIZZARD_FRAG = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform float u_boost;

const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm3(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * vnoise(p);
    p = ROT * p * 2.04 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}

float fbm4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = ROT * p * 2.02 + vec2(11.3, 27.9);
    amp *= 0.5;
  }
  return v;
}

float mistRibbon(
  vec2 uv,
  float t,
  float angle,
  float stretchY,
  float scale,
  float speed,
  float seed
) {
  float c = cos(angle);
  float s = sin(angle);
  vec2 dir = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);

  vec2 flow = vec2(dir.x - t * speed, dir.y * stretchY);

  vec2 q;
  q.x = fbm3(flow * scale + vec2(seed, seed * 1.63) + vec2(t * 0.032, -t * 0.022));
  q.y = fbm3(flow * scale + vec2(5.2 + seed, 1.3) + vec2(-t * 0.028, t * 0.038));

  vec2 r;
  r.x = fbm3(flow * scale * 1.2 + 1.85 * q + vec2(1.7, 9.2) - vec2(t * 0.045, 0.0));
  r.y = fbm3(flow * scale * 1.2 + 1.85 * q + vec2(8.3, 2.8) + vec2(0.0, t * 0.035));

  float field = fbm4(vec2(flow.x * scale * 0.72, flow.y * scale * 1.3) + 1.7 * r);

  float wispy = smoothstep(0.41, 0.85, field);
  float core = smoothstep(0.58, 0.90, field);

  float env = smoothstep(
    0.30,
    0.72,
    fbm3(dir * 0.58 + vec2(-t * speed * 0.34 + seed * 2.9, t * 0.018))
  );

  return (wispy * 0.62 + core * 0.52) * env;
}

float snowLayer(
  vec2 uv,
  float scale,
  float t,
  float speedY,
  float windX,
  float sizeBase,
  float softEdge,
  float seed
) {
  vec2 p = uv * scale;
  p.y += t * speedY;
  p.x -= t * windX + sin(t * 0.22 + seed) * 0.42;

  vec2 gv = fract(p) - 0.5;
  vec2 id = floor(p);

  float h1 = hash21(id + seed);
  float h2 = hash21(id + seed + 19.19);
  float h3 = hash21(id + seed + 47.73);
  if (h3 < 0.36) return 0.0;

  float freq = 0.65 + h1 * 1.05;
  vec2 offs = vec2(
    sin(t * freq + h2 * 6.2831) * 0.21,
    cos(t * freq * 0.78 + h1 * 6.2831) * 0.14
  );

  float d = length(gv - offs);
  float r = sizeBase * (0.55 + h2 * 0.72);
  float m = smoothstep(r + softEdge, r * 0.16, d);
  float twinkle = 0.66 + 0.34 * sin(t * (1.1 + h1 * 1.8) + h3 * 6.2831);
  return m * twinkle;
}

void main() {
  vec2 res = max(u_res, vec2(1.0));
  vec2 st = gl_FragCoord.xy / res;
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float t = u_time;
  float boostMult = 1.0 + u_boost * 0.65;

  vec3 col = mix(vec3(0.035, 0.052, 0.094), vec3(0.052, 0.078, 0.132), st.y);

  float topGlow = exp(-dot(vec2(st.x - 0.5, st.y - 1.05) * vec2(1.3, 2.2), vec2(st.x - 0.5, st.y - 1.05) * vec2(1.3, 2.2)));
  float rightGlow = exp(-dot(vec2(st.x - 0.90, st.y - 0.28) * vec2(1.8, 2.0), vec2(st.x - 0.90, st.y - 0.28) * vec2(1.8, 2.0)));
  float leftViolet = exp(-dot(vec2(st.x - 0.08, st.y - 0.22) * vec2(1.9, 2.1), vec2(st.x - 0.08, st.y - 0.22) * vec2(1.9, 2.1)));

  col += vec3(0.025, 0.085, 0.125) * topGlow * 0.65;
  col += vec3(0.03, 0.11, 0.18) * rightGlow * (0.55 + u_boost * 0.28);
  col += vec3(0.045, 0.035, 0.11) * leftViolet * 0.45;

  float rMain = mistRibbon(uv, t, -0.34, 2.35, 1.12, 0.082, 1.3);
  float rCross = mistRibbon(uv + vec2(0.4, -0.2), t, -0.09, 2.95, 1.48, 0.115, 4.9);
  float rCounter = mistRibbon(uv + vec2(-0.3, 0.3), t, 0.23, 2.15, 0.88, -0.052, 8.7);

  vec3 mistToneA = vec3(0.72, 0.86, 0.98);
  vec3 mistToneB = vec3(0.84, 0.93, 1.0);
  vec3 mistToneC = vec3(0.56, 0.78, 0.96);

  float centerMask = mix(0.66, 1.0, smoothstep(0.0, 0.58, length((st - 0.5) * vec2(1.1, 1.4))));

  col += mistToneA * rMain * 0.20 * centerMask * boostMult;
  col += mistToneB * rCross * 0.14 * centerMask * boostMult;
  col += mistToneC * rCounter * 0.11 * centerMask * boostMult;

  float dustFine = snowLayer(uv, 24.0, t, 0.16, 0.48, 0.038, 0.038, 2.1);
  float dustMid = snowLayer(uv, 11.5, t, 0.28, 0.36, 0.052, 0.048, 7.4);
  float bokehFar = snowLayer(uv, 4.2, t, 0.18, 0.24, 0.085, 0.095, 13.7);

  col += vec3(0.86, 0.94, 1.0) * dustFine * (0.36 + u_boost * 0.16);
  col += vec3(0.92, 0.97, 1.0) * dustMid * (0.46 + u_boost * 0.2);
  col += vec3(0.76, 0.90, 1.0) * bokehFar * 0.13;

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

function createCrystalSprite(variant: 0 | 1 | 2, soft: boolean): HTMLCanvasElement {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;

  const cx = size / 2;
  const cy = size / 2;
  const R = 36;

  g.translate(cx, cy);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const drawShape = (strokeColor: string, lw: number) => {
    g.strokeStyle = strokeColor;
    g.lineWidth = lw;

    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -R);
      g.stroke();

      if (variant === 0) {
        const branches: [number, number, number][] = [
          [-R * 0.36, 9.5, 7],
          [-R * 0.62, 11.5, 9],
          [-R * 0.84, 6.2, 5.2],
        ];
        for (const [y, dx, dy] of branches) {
          g.beginPath();
          g.moveTo(-dx, y - dy);
          g.lineTo(0, y);
          g.lineTo(dx, y - dy);
          g.stroke();
        }
      } else if (variant === 1) {
        g.beginPath();
        g.moveTo(-8, -R * 0.56);
        g.lineTo(0, -R * 0.38);
        g.lineTo(8, -R * 0.56);
        g.moveTo(-11, -R * 0.82);
        g.lineTo(0, -R * 0.64);
        g.lineTo(11, -R * 0.82);
        g.moveTo(-4.5, -R * 0.96);
        g.lineTo(0, -R * 0.86);
        g.lineTo(4.5, -R * 0.96);
        g.stroke();
      } else {
        g.beginPath();
        g.moveTo(-9, -R * 0.78);
        g.lineTo(0, -R * 0.56);
        g.lineTo(9, -R * 0.78);
        g.moveTo(-6, -R * 0.52);
        g.lineTo(0, -R * 0.32);
        g.lineTo(6, -R * 0.52);
        g.stroke();
      }
      g.restore();
    }

    if (variant !== 0) {
      g.beginPath();
      const hr = variant === 1 ? 8 : 11;
      for (let i = 0; i <= 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * hr;
        const py = Math.sin(a) * hr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
  };

  if (soft) {
    drawShape('rgba(186, 230, 253, 0.12)', 11);
    drawShape('rgba(224, 242, 254, 0.2)', 6.5);
    drawShape('rgba(255, 255, 255, 0.38)', 3.2);
  } else {
    drawShape('rgba(186, 230, 253, 0.18)', 6.5);
    drawShape('rgba(224, 242, 254, 0.42)', 3.6);
    drawShape('rgba(255, 255, 255, 0.94)', 1.9);
  }

  return c;
}

export function WinterBackground() {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flakeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glCanvas = glCanvasRef.current;
    const flakeCanvas = flakeCanvasRef.current;
    if (!glCanvas || !flakeCanvas) return;

    const gl = glCanvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default',
    });

    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let vertShader: WebGLShader | null = null;
    let fragShader: WebGLShader | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uBoostLoc: WebGLUniformLocation | null = null;
    let contextLost = false;

    if (gl) {
      vertShader = compileShader(gl, gl.VERTEX_SHADER, BLIZZARD_VERT);
      fragShader = compileShader(gl, gl.FRAGMENT_SHADER, BLIZZARD_FRAG);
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
            uBoostLoc = gl.getUniformLocation(program, 'u_boost');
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

    const ctx = flakeCanvas.getContext('2d');
    const crispSprites = [
      createCrystalSprite(0, false),
      createCrystalSprite(1, false),
      createCrystalSprite(2, false),
    ];
    const softSprites = [
      createCrystalSprite(0, true),
      createCrystalSprite(1, true),
      createCrystalSprite(2, true),
    ];

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      // Мобільна оптимізація: легший рендер шейдера на вузьких екранах
      const isMobile = width < 768;
      const glScale = isMobile ? 0.5 : 0.68;
      glCanvas.width = Math.max(1, Math.floor(width * glScale));
      glCanvas.height = Math.max(1, Math.floor(height * glScale));
      glCanvas.style.width = `${width}px`;
      glCanvas.style.height = `${height}px`;
      if (gl && !contextLost) {
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      }

      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
        flakeCanvas.width = Math.floor(width * dpr);
        flakeCanvas.height = Math.floor(height * dpr);
        flakeCanvas.style.width = `${width}px`;
        flakeCanvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();

    const isMobileInit = width < 768;
    const crystalCount = isMobileInit
      ? Math.min(9, Math.max(6, Math.floor(width / 65)))
      : Math.min(16, Math.max(10, Math.floor(width / 120)));

    const crystals: CrystalFlake[] = Array.from({ length: crystalCount }, (_, i) => {
      const blurred = i % 3 === 1;
      const size = blurred ? 18 + Math.random() * 18 : 14 + Math.random() * 18;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        variant: (i % 3) as 0 | 1 | 2,
        blurred,
        speedX: 14 + Math.random() * 24,
        speedY: 14 + Math.random() * 22,
        swayFreq: 0.4 + Math.random() * 0.65,
        swayAmp: 12 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        opacity: blurred ? 0.22 + Math.random() * 0.18 : 0.34 + Math.random() * 0.28,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.55,
      };
    });

    // Інтерактивний стан салюту та пориву вітру
    let boost = 0;
    const burstParticles: BurstParticle[] = [];
    const burstPalette = ['#ffffff', '#e0f2fe', '#67e8f9', '#d8b4fe', '#f0abfc'];

    const onTreeBurst = (e: Event) => {
      const ce = e as CustomEvent<{ x: number; y: number }>;
      const ox = ce.detail?.x ?? width * 0.85;
      const oy = ce.detail?.y ?? height * 0.72;
      boost = 1.0;

      for (let i = 0; i < 28; i++) {
        const angle = -Math.PI * 0.95 + Math.random() * Math.PI * 0.9 + (Math.random() - 0.5) * 0.3;
        const speed = 75 + Math.random() * 175;
        burstParticles.push({
          x: ox + (Math.random() - 0.5) * 28,
          y: oy + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: i % 3 === 0 ? 12 + Math.random() * 8 : 3 + Math.random() * 3.5,
          life: 0,
          maxLife: 1.4 + Math.random() * 1.1,
          color: burstPalette[i % burstPalette.length],
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 3.5,
          isStar: i % 3 === 0,
        });
      }
    };
    window.addEventListener('winter-tree-burst', onTreeBurst);

    const renderFrame = (timeSec: number, dt: number) => {
      if (boost > 0) {
        boost = Math.max(0, boost - dt * 0.36);
      }

      if (gl && program && !contextLost) {
        gl.useProgram(program);
        gl.uniform2f(uResLoc, glCanvas.width, glCanvas.height);
        gl.uniform1f(uTimeLoc, timeSec + boost * 1.2);
        gl.uniform1f(uBoostLoc, boost);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        const globalWindX = (12 * Math.sin(timeSec * 0.16) + 8 * Math.cos(timeSec * 0.08 + 1.0)) * (1 + boost * 1.8);

        for (const cr of crystals) {
          const swayX = Math.sin(timeSec * cr.swayFreq + cr.phase) * cr.swayAmp;
          cr.x += (cr.speedX * (1 + boost * 0.9) + globalWindX + swayX) * dt;
          cr.y += cr.speedY * (1 + boost * 0.45) * dt;
          cr.rot += cr.rotSpeed * (1 + boost * 1.2) * dt;

          if (cr.y > height + cr.size) {
            cr.y = -cr.size - Math.random() * 40;
            cr.x = Math.random() * width;
          }
          if (cr.x > width + cr.size + 20) cr.x = -cr.size;
          else if (cr.x < -cr.size - 20) cr.x = width + cr.size;

          const sprite = cr.blurred ? softSprites[cr.variant] : crispSprites[cr.variant];
          ctx.save();
          ctx.globalAlpha = Math.min(1, cr.opacity + boost * 0.18);
          ctx.translate(cr.x, cr.y);
          ctx.rotate(cr.rot);
          ctx.drawImage(sprite, -cr.size / 2, -cr.size / 2, cr.size, cr.size);
          ctx.restore();
        }

        // Частинки салюту від кліку по ялинці
        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const p = burstParticles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            burstParticles.splice(i, 1);
            continue;
          }
          p.vy += 120 * dt; // легка гравітація
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.rotSpeed * dt;

          const alpha = Math.pow(1 - p.life / p.maxLife, 1.3);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (p.isStar) {
            ctx.drawImage(crispSprites[i % 3], -p.size / 2, -p.size / 2, p.size, p.size);
          } else {
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    };

    const handleResize = () => {
      resize();
      if (prefersReduced) renderFrame(14.0, 0);
    };
    window.addEventListener('resize', handleResize);

    if (prefersReduced) {
      renderFrame(14.0, 0);
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('winter-tree-burst', onTreeBurst);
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
        renderFrame((now - startTs) / 1000 + 8.0, dt);
      }
      lastTs = now;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('winter-tree-burst', onTreeBurst);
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
        @keyframes winter-sway {
          0%, 100% { transform: rotate(-2.4deg); }
          50% { transform: rotate(2.4deg); }
        }
        @keyframes winter-sway-alt {
          0%, 100% { transform: rotate(2.2deg); }
          50% { transform: rotate(-2.2deg); }
        }
        @keyframes winter-twinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.25); }
        }
        @keyframes winter-aura-breathe {
          0%, 100% { opacity: 0.62; transform: scale(0.96); }
          50% { opacity: 0.92; transform: scale(1.04); }
        }
        .winter-ornament-sway {
          transform-origin: top center;
          animation: winter-sway 5.2s ease-in-out infinite;
        }
        .winter-ornament-sway-alt {
          transform-origin: top center;
          animation: winter-sway-alt 6.1s ease-in-out infinite;
        }
        .winter-dot-twinkle {
          animation: winter-twinkle 3.2s ease-in-out infinite;
        }
        .winter-tree-aura {
          animation: winter-aura-breathe 4.6s ease-in-out infinite;
        }
        .winter-tree-btn:active {
          transform: translateX(-50%) scale(0.97);
        }
        @media (prefers-reduced-motion: reduce) {
          .winter-ornament-sway,
          .winter-ornament-sway-alt,
          .winter-dot-twinkle,
          .winter-tree-aura {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B0F19]"
      >
        <canvas ref={glCanvasRef} className="block w-full h-full" />
        <canvas ref={flakeCanvasRef} className="absolute inset-0 block w-full h-full" />
      </div>
    </>
  );
}

/* ============================================================================
 *  3D-СНІГОВИЙ НАМЕТ + ІНТЕРАКТИВНА ЯЛИНКА (із плавною появою)
 * ========================================================================== */

export function WinterSnowBank({
  treePlacement = 'calendar',
}: {
  treePlacement?: TreePlacement;
}) {
  const [treeLoaded, setTreeLoaded] = useState(false);
  const [bankLoaded, setBankLoaded] = useState(false);

  const isAuth = treePlacement === 'auth';
  const showTree = treePlacement !== 'none';

  const handleTreeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    emitTreeBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.42);
  };

  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 z-10 overflow-visible"
      style={{
        bottom: 'clamp(0px, calc(42px - 2.2vw), 42px)',
      }}
    >
      <div className="relative w-full aspect-[21/9]">
        {/* Інтерактивна неонова ялинка */}
        {showTree && (
          <button
            type="button"
            onClick={handleTreeClick}
            title="Натисни для снігового салюту"
            aria-label="Запустити святковий сніговий салют"
            className={
              isAuth
                ? 'winter-tree-btn pointer-events-auto cursor-pointer hidden lg:block absolute -translate-x-1/2 aspect-[3/4] z-0 bg-transparent border-0 p-0 focus:outline-none transition-transform duration-200 hover:scale-[1.03]'
                : 'winter-tree-btn pointer-events-auto cursor-pointer hidden xl:block absolute -translate-x-1/2 aspect-[3/4] z-0 bg-transparent border-0 p-0 focus:outline-none transition-transform duration-200 hover:scale-[1.03]'
            }
            style={{
              left: isAuth ? '80%' : '91%',
              bottom: isAuth ? '24.4%' : '20.6%',
              width: isAuth ? '17.5%' : '16%',
            }}
          >
            <div
              className="winter-tree-aura absolute inset-[6%_10%_12%_10%] rounded-full blur-[28px]"
              style={{
                background:
                  'radial-gradient(ellipse 52% 58% at 50% 56%, rgba(103, 232, 249, 0.36) 0%, rgba(168, 85, 247, 0.2) 56%, transparent 78%)',
              }}
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 bottom-[2%] w-[78%] h-[12%] rounded-full blur-[12px]"
              style={{
                background:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(224, 242, 254, 0.72) 0%, rgba(103, 232, 249, 0.32) 45%, transparent 78%)',
              }}
            />
            {/* Після конвертації у WebP заміни шлях на /winter/tree.webp */}
            <img
              src="/winter/tree.webp"
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              onLoad={() => setTreeLoaded(true)}
              className={`relative z-10 w-full h-full object-contain object-bottom block select-none transition-opacity duration-700 ${
                treeLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
            {treeLoaded &&
              TREE_SPARKLES.map((sp, i) => (
                <span
                  key={i}
                  className="winter-dot-twinkle absolute z-20 rounded-full"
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
          </button>
        )}

        {/* Після конвертації у WebP заміни шлях на /winter/snowbank.webp */}
        <img
          src="/winter/snowbank.webp"
          alt=""
          loading="eager"
          decoding="async"
          draggable={false}
          onLoad={() => setBankLoaded(true)}
          className={`relative z-10 w-full h-full object-contain object-bottom block select-none pointer-events-none transition-opacity duration-700 ${
            bankLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            filter: 'drop-shadow(0 -6px 18px rgba(125, 211, 252, 0.22))',
          }}
        />

        {bankLoaded &&
          SNOW_SPARKLES.map((s, idx) => (
            <span
              key={idx}
              className="winter-dot-twinkle absolute z-20 rounded-full bg-white pointer-events-none"
              style={{
                left: s.left,
                bottom: s.bottom,
                width: s.size,
                height: s.size,
                animationDelay: s.delay,
                boxShadow: '0 0 7px rgba(224, 242, 254, 0.98)',
              }}
            />
          ))}
      </div>
    </div>
  );
}

export function GlowingWinterTree(_props?: { placement?: 'calendar' | 'admin' | 'auth' }) {
  return null;
}

/* ============================================================================
 *  ПІДВІСНІ ПРИКРАСИ КАРТОК + ІНІЙ ПО КУТАХ
 * ========================================================================== */

function StringMountPin() {
  return (
    <span
      aria-hidden="true"
      className="w-1.5 h-1.5 rounded-full bg-cyan-100/95 -mt-[3px] shrink-0"
      style={{ boxShadow: '0 0 6px rgba(186, 230, 253, 0.95)' }}
    />
  );
}

function SilverGlassBauble({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `silverBauble-${uid}`;
  return (
    <svg width={size} height={size * 1.18} viewBox="0 0 22 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.45))' }}>
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="32%" stopColor="#e2e8f0" />
          <stop offset="68%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </radialGradient>
      </defs>
      <rect x="8.8" y="1" width="4.4" height="3.2" rx="0.9" fill="#cbd5e1" />
      <circle cx="11" cy="14" r="9.2" fill={`url(#${gradId})`} stroke="#e0f2fe" strokeWidth="0.45" strokeOpacity="0.55" />
      <ellipse cx="8" cy="10.2" rx="2.8" ry="1.8" transform="rotate(-25 8 10.2)" fill="#ffffff" opacity="0.65" />
      <g fill="#f8fafc" opacity="0.55">
        <circle cx="13.5" cy="12" r="0.6" />
        <circle cx="14.8" cy="15.5" r="0.7" />
        <circle cx="9.2" cy="17.2" r="0.6" />
        <circle cx="12.2" cy="18.6" r="0.5" />
        <circle cx="6.8" cy="14.8" r="0.55" />
      </g>
    </svg>
  );
}

function GingerbreadManOrnament({ size = 22 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const bodyId = `gmanBody-${uid}`;
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 28 32" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <linearGradient id={bodyId} x1="6" y1="4" x2="22" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d99652" />
          <stop offset="55%" stopColor="#b57034" />
          <stop offset="100%" stopColor="#7f4719" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="2.6" r="1.6" stroke="#fde68a" strokeWidth="1" fill="none" />
      <circle cx="14" cy="8.5" r="5.2" fill={`url(#${bodyId})`} stroke="#6c3912" strokeWidth="0.6" />
      <path
        d="M5 15.2 C3.5 15.2, 2.8 16.5, 3.3 17.8 C3.8 19, 5.2 19.3, 6.8 18.8 L10 17.8 L9.3 23.2 L7.2 27.6 C6.5 29, 7.2 30.6, 8.7 30.9 C10 31.2, 11.2 30.3, 11.7 28.9 L14 23.8 L16.3 28.9 C16.8 30.3, 18 31.2, 19.3 30.9 C20.8 30.6, 21.5 29, 20.8 27.6 L18.7 23.2 L18 17.8 L21.2 18.8 C22.8 19.3, 24.2 19, 24.7 17.8 C25.2 16.5, 24.5 15.2, 23 15.2 L18.4 13.7 C16.8 13.2, 11.2 13.2, 9.6 13.7 Z"
        fill={`url(#${bodyId})`}
        stroke="#6c3912"
        strokeWidth="0.6"
      />
      <path d="M5.6 15.5 C6.3 16.5, 6 17.8, 6.7 18.6" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M22.4 15.5 C21.7 16.5, 22 17.8, 21.3 18.6" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M7.6 26.8 C8.8 26.1, 10.3 26.8, 11.5 27.4" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20.4 26.8 C19.2 26.1, 17.7 26.8, 16.5 27.4" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="0.95" fill="#f8fafc" />
      <circle cx="16" cy="7.5" r="0.95" fill="#f8fafc" />
      <path d="M11.6 10.1 C12.8 11.5, 15.2 11.5, 16.4 10.1" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
      <path d="M11.7 14.3 L14 15.2 L11.7 16.1 Z M16.3 14.3 L14 15.2 L16.3 16.1 Z" fill="#f43f5e" />
      <circle cx="14" cy="18.2" r="1.2" fill="#67e8f9" />
      <circle cx="14" cy="21.5" r="1.2" fill="#fde68a" />
    </svg>
  );
}

function CandyCaneOrnament({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const clipId = `caneClip-${uid}`;
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 24 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <clipPath id={clipId}>
          <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="24" height="30" fill="#f8fafc" />
        <g stroke="#e11d48" strokeWidth="3.2">
          <line x1="-4" y1="6" x2="24" y2="-2" />
          <line x1="-4" y1="13" x2="24" y2="5" />
          <line x1="-4" y1="20" x2="24" y2="12" />
          <line x1="-4" y1="27" x2="24" y2="19" />
          <line x1="-4" y1="34" x2="24" y2="26" />
        </g>
      </g>
      <path d="M16.2 26.2 L16.2 9.5 C16.2 6, 13.4 3.1, 10 3.1" stroke="#ffffff" strokeWidth="0.9" strokeOpacity="0.7" strokeLinecap="round" transform="translate(1 0)" />
      <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" stroke="#fecdd3" strokeWidth="0.5" strokeOpacity="0.65" />
    </svg>
  );
}

function BellOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const goldId = `bellGold-${uid}`;
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 24 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.35))' }}>
      <defs>
        <linearGradient id={goldId} x1="4" y1="6" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <path d="M12 5.2 C9 2, 6.2 4.5, 9.5 6.4 L12 6.4 Z" fill="#f43f5e" />
      <path d="M12 5.2 C15 2, 17.8 4.5, 14.5 6.4 L12 6.4 Z" fill="#e11d48" />
      <circle cx="12" cy="5.8" r="1.4" fill="#fda4af" />
      <path d="M12 6 C7.8 6, 6.2 10.5, 5.8 14.5 C5.4 17.6, 3.8 18.8, 3.2 19.6 C3 20.1, 3.3 20.7, 4 20.7 L20 20.7 C20.7 20.7, 21 20.1, 20.8 19.6 C20.2 18.8, 18.6 17.6, 18.2 14.5 C17.8 10.5, 16.2 6, 12 6 Z" fill={`url(#${goldId})`} />
      <path d="M9.6 8.8 C8.5 11.2, 8.2 14.6, 7.2 17.6" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.65" strokeLinecap="round" />
      <circle cx="12" cy="21.6" r="2.1" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />
    </svg>
  );
}

function MittenOrnament({ size = 19 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const redId = `mittenRed-${uid}`;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id={redId} x1="5" y1="8" x2="20" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <rect x="6" y="3" width="12.5" height="5" rx="2.5" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.6" />
      <path d="M6.8 8 L17.6 8 L18.4 17.5 C18.8 22.8, 15.6 25.8, 11.6 25.8 C7.8 25.8, 5.4 23.2, 5.4 18.8 L5.4 16.2 L3.1 17.8 C1.9 18.6, 0.7 17.5, 1.3 16.2 L3.8 11.4 C4.6 9.8, 5.7 9, 6.8 8 Z" fill={`url(#${redId})`} />
      <path d="M12.2 13.8 L12.9 15.8 L15 16.2 L12.9 16.8 L12.2 18.8 L11.5 16.8 L9.4 16.2 L11.5 15.8 Z" fill="#fef3c7" opacity="0.92" />
    </svg>
  );
}

function StockingOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const velvetId = `stockingVelvet-${uid}`;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id={velvetId} x1="8" y1="6" x2="20" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="65%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>
      <rect x="8.2" y="2.5" width="11" height="4.8" rx="2.2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
      <path d="M9.2 7.2 L18.2 7.2 L18.2 17.5 C18.2 21.8, 15.4 25.2, 10.6 25.2 L5.8 25.2 C3.4 25.2, 1.8 23.6, 2 21.2 C2.2 19, 3.8 17.6, 6 17.6 L9.2 17.6 Z" fill={`url(#${velvetId})`} />
      <path d="M6 17.6 C3.8 17.6, 2.2 19, 2 21.2 C1.8 23.6, 3.4 25.2, 5.8 25.2 L7.4 25.2 C6.4 22.8, 6.4 19.6, 7.2 17.6 Z" fill="#fef3c7" opacity="0.9" />
      <path d="M18.2 18.2 C15.2 18.4, 13.6 20.6, 13.8 23.8 C16.6 22.8, 18.2 20.6, 18.2 18.2 Z" fill="#fef3c7" opacity="0.88" />
    </svg>
  );
}

function VintageIcicleOrnament({ size = 15 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const iceId = `vIce-${uid}`;
  return (
    <svg width={size} height={size * 1.95} viewBox="0 0 18 36" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 7px rgba(103,232,249,0.5))' }}>
      <defs>
        <linearGradient id={iceId} x1="2" y1="5" x2="16" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.45" />
          <stop offset="72%" stopColor="#a5f3fc" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <rect x="6.5" y="1" width="5" height="3.2" rx="1" fill="#cbd5e1" />
      <path d="M9 4.2 C12.5 5.4, 13.8 8.2, 12.6 10.6 C11.4 13, 12.2 14.8, 11.4 17.5 C10.6 20.2, 10.2 24.4, 9 34 C7.8 24.4, 7.4 20.2, 6.6 17.5 C5.8 14.8, 6.6 13, 5.4 10.6 C4.2 8.2, 5.5 5.4, 9 4.2 Z" fill={`url(#${iceId})`} stroke="#e0f2fe" strokeWidth="0.6" />
      <path d="M6.4 9.5 C8.5 10.4, 10.6 10.4, 12.2 9.2" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.75" />
      <path d="M6.8 15.6 C8.4 16.4, 10.2 16.4, 11.4 15.4" stroke="#ffffff" strokeWidth="0.75" strokeOpacity="0.65" />
      <line x1="7.8" y1="6.4" x2="8.8" y2="30" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.7" strokeLinecap="round" />
    </svg>
  );
}

function DiamondBaubleOrnament({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const glassId = `diamGlass-${uid}`;
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 22 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.48))' }}>
      <defs>
        <linearGradient id={glassId} x1="2" y1="6" x2="20" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#cbd5e1" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#334155" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect x="8.5" y="2" width="5" height="3.2" rx="1" fill="#e2e8f0" />
      <polygon points="11,5.2 20,15 11,27.5 2,15" fill={`url(#${glassId})`} stroke="#e0f2fe" strokeWidth="0.7" />
      <polyline points="2,15 11,13 20,15" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.7" />
      <line x1="11" y1="5.2" x2="11" y2="27.5" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.6" />
      <polygon points="11,5.2 14.5,14 11,27.5" fill="#bae6fd" fillOpacity="0.22" />
    </svg>
  );
}

function PatternedBaubleOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const baubleId = `patBauble-${uid}`;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 10px rgba(167,139,250,0.55))' }}>
      <defs>
        <radialGradient id={baubleId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f5f3ff" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
      </defs>
      <rect x="9.5" y="1.5" width="5" height="3.4" rx="1" fill="#ddd6fe" />
      <circle cx="12" cy="15.2" r="9.8" fill={`url(#${baubleId})`} />
      <polyline points="2.8,15.5 6,12.5 9,15.5 12,12.5 15,15.5 18,12.5 21.2,15.5" stroke="#f5f3ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <circle cx="7.5" cy="18.6" r="1" fill="#fde68a" opacity="0.85" />
      <circle cx="12" cy="19.5" r="1" fill="#e0f2fe" opacity="0.9" />
      <circle cx="16.5" cy="18.6" r="1" fill="#fde68a" opacity="0.85" />
    </svg>
  );
}

function SnowflakeCrystalA({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 5px rgba(186,230,253,0.75))' }}>
      <g stroke="#e0f2fe" strokeWidth="1.25" strokeLinecap="round">
        <line x1="12" y1="1.8" x2="12" y2="22.2" />
        <line x1="3.2" y1="6.9" x2="20.8" y2="17.1" />
        <line x1="20.8" y1="6.9" x2="3.2" y2="17.1" />
        <path d="M9.4 5 L12 7.5 L14.6 5" />
        <path d="M9.4 19 L12 16.5 L14.6 19" />
        <path d="M5.2 10.6 L8.1 10.1 L7.6 7.1" />
        <path d="M18.8 13.4 L15.9 13.9 L16.4 16.9" />
        <path d="M16.4 7.1 L15.9 10.1 L18.8 10.6" />
        <path d="M7.6 16.9 L8.1 13.9 L5.2 13.4" />
      </g>
    </svg>
  );
}

function SnowflakeStarB({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(103,232,249,0.7))' }}>
      <g stroke="#a5f3fc" strokeWidth="1.2" strokeLinecap="round">
        <line x1="12" y1="1.5" x2="12" y2="22.5" />
        <line x1="1.5" y1="12" x2="22.5" y2="12" />
        <line x1="4.8" y1="4.8" x2="19.2" y2="19.2" />
        <line x1="19.2" y1="4.8" x2="4.8" y2="19.2" />
      </g>
      <polygon points="12,7.5 16.5,12 12,16.5 7.5,12" stroke="#ffffff" strokeWidth="1" fill="#e0f2fe" fillOpacity="0.22" />
    </svg>
  );
}

function SnowflakeLaceC({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(224,242,254,0.75))' }}>
      <polygon points="12,6.2 17,9.1 17,14.9 12,17.8 7,14.9 7,9.1" stroke="#bae6fd" strokeWidth="1.15" fill="none" />
      <g stroke="#f0f9ff" strokeWidth="1.1" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="6.2" />
        <line x1="12" y1="17.8" x2="12" y2="22" />
        <line x1="3.3" y1="7" x2="7" y2="9.1" />
        <line x1="17" y1="14.9" x2="20.7" y2="17" />
        <line x1="20.7" y1="7" x2="17" y2="9.1" />
        <line x1="7" y1="14.9" x2="3.3" y2="17" />
      </g>
      <circle cx="12" cy="2" r="1.2" fill="#ffffff" />
      <circle cx="12" cy="22" r="1.2" fill="#ffffff" />
      <circle cx="3.3" cy="7" r="1.2" fill="#e0f2fe" />
      <circle cx="20.7" cy="17" r="1.2" fill="#e0f2fe" />
      <circle cx="20.7" cy="7" r="1.2" fill="#e0f2fe" />
      <circle cx="3.3" cy="17" r="1.2" fill="#e0f2fe" />
    </svg>
  );
}

function NorthStarOrnament({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(103,232,249,0.85))' }}>
      <path d="M12 0.8 L13.8 10.2 L23.2 12 L13.8 13.8 L12 23.2 L10.2 13.8 L0.8 12 L10.2 10.2 Z" fill="#f0f9ff" />
      <path d="M7 7 L12 10.8 L17 7 L13.2 12 L17 17 L12 13.2 L7 17 L10.8 12 Z" fill="#a5f3fc" opacity="0.65" />
    </svg>
  );
}

function FrostCornerPattern({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 88 52"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute top-0 ${flip ? 'right-0 -scale-x-100' : 'left-0'} w-[74px] sm:w-[88px] h-auto opacity-85 z-0`}
    >
      <g stroke="#bae6fd" strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.62">
        <path d="M1 2 Q18 8, 34 2" />
        <path d="M1 2 C10 14, 18 22, 34 26" />
        <path d="M11 12 L19 10" />
        <path d="M14 16 L10 25" />
        <path d="M22 21 L29 17" />
        <path d="M1 12 C6 22, 10 34, 8 46" />
        <path d="M6 27 L15 31" />
        <path d="M26 2 C38 9, 54 11, 78 4" />
        <path d="M44 8 L50 16" />
        <path d="M60 8 L66 13" />
      </g>
      <g fill="#f0f9ff" opacity="0.78">
        <circle cx="19" cy="10" r="1.05" />
        <circle cx="34" cy="26" r="1.2" />
        <circle cx="10" cy="25" r="0.9" />
        <circle cx="8" cy="46" r="1" />
        <circle cx="50" cy="16" r="1.05" />
        <circle cx="78" cy="4" r="1.15" />
      </g>
    </svg>
  );
}

export type FrostedVariant =
  | 'balanceLeft'
  | 'balanceRight'
  | 'calendar'
  | 'form'
  | 'myRequests'
  | 'leads'
  | 'whitelist'
  | 'employees'
  | 'requests'
  | 'auth';

export function FrostedCardOverlay({
  variant,
  hangBottom = false,
}: {
  variant: FrostedVariant;
  hangBottom?: boolean;
}) {
  const isWide = variant === 'calendar' || variant === 'employees' || variant === 'requests';
  const radiusClass = variant === 'auth' ? 'rounded-3xl' : 'rounded-2xl';

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{
          margin: 0,
          boxShadow:
            'inset 0 1.5px 0 0 rgba(224, 242, 254, 0.65), inset 0 22px 34px -18px rgba(125, 211, 252, 0.34), inset 14px 0 28px -22px rgba(186, 230, 253, 0.25), inset -14px 0 28px -22px rgba(186, 230, 253, 0.25)',
          background: isWide
            ? 'radial-gradient(ellipse 30% 24% at 0% 0%, rgba(186, 230, 253, 0.22) 0%, transparent 72%), radial-gradient(ellipse 30% 24% at 100% 0%, rgba(186, 230, 253, 0.2) 0%, transparent 72%)'
            : 'radial-gradient(ellipse 58% 50% at 100% 0%, rgba(186, 230, 253, 0.26) 0%, transparent 72%), radial-gradient(ellipse 36% 42% at 0% 0%, rgba(165, 243, 252, 0.16) 0%, transparent 72%)',
        }}
      >
        <FrostCornerPattern />
        <FrostCornerPattern flip />
      </div>

      {(variant === 'balanceLeft' || variant === 'leads') && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3 z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center">
            <StringMountPin />
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <GingerbreadManOrnament size={22} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.5s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-cyan-200/40" />
            <SnowflakeCrystalA size={18} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.7s' }}>
            <StringMountPin />
            <div className="w-px h-9 bg-gradient-to-b from-cyan-100/75 to-white/40" />
            <BellOrnament size={18} />
          </div>
        </div>
      )}

      {(variant === 'balanceRight' || variant === 'whitelist') && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3.5 z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.8s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <CandyCaneOrnament size={16} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.0s' }}>
            <StringMountPin />
            <div className="w-px h-8 bg-gradient-to-b from-cyan-100/80 to-cyan-200/40" />
            <SnowflakeStarB size={18} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-3.1s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/80 to-purple-200/40" />
            <MittenOrnament size={19} />
          </div>
        </div>
      )}

      {variant === 'employees' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:flex items-start gap-3.5 absolute top-0 right-6 z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.9s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <NorthStarOrnament size={16} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.8s' }}>
            <StringMountPin />
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/80 to-cyan-200/40" />
            <SnowflakeLaceC size={19} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.6s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <DiamondBaubleOrnament size={15} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-purple-100/80 to-white/35" />
            <PatternedBaubleOrnament size={17} />
          </div>
        </div>
      )}

      {variant === 'requests' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:flex items-start gap-5 absolute top-0 left-[44%] -translate-x-1/2 z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-3 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <VintageIcicleOrnament size={14} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.5s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <StockingOrnament size={18} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.2s' }}>
            <StringMountPin />
            <div className="w-px h-3.5 bg-gradient-to-b from-cyan-100/85 to-cyan-200/45" />
            <SnowflakeLaceC size={20} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
            <StringMountPin />
            <div className="w-px h-4.5 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <DiamondBaubleOrnament size={15} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
            <StringMountPin />
            <div className="w-px h-6 bg-gradient-to-b from-purple-100/85 to-purple-200/45" />
            <PatternedBaubleOrnament size={17} />
          </div>
        </div>
      )}

      {variant === 'auth' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 left-7 flex items-start gap-2.5 z-10"
            style={{ margin: 0 }}
          >
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
              <StringMountPin />
              <div className="w-px h-2 bg-gradient-to-b from-cyan-100/90 to-white/45" />
              <NorthStarOrnament size={14} />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 right-7 flex items-start gap-2.5 z-10"
            style={{ margin: 0 }}
          >
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.6s' }}>
              <StringMountPin />
              <div className="w-px h-2.5 bg-gradient-to-b from-cyan-100/90 to-cyan-200/45" />
              <SnowflakeCrystalA size={15} />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none flex items-start justify-between w-full px-7 absolute top-full left-0 z-10"
            style={{ margin: 0 }}
          >
            <div className="flex items-start gap-3">
              <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
                <StringMountPin />
                <div className="w-px h-5 bg-gradient-to-b from-cyan-200/85 to-white/45" />
                <SilverGlassBauble size={14} />
              </div>
              <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.3s' }}>
                <StringMountPin />
                <div className="w-px h-9 bg-gradient-to-b from-cyan-200/80 to-white/40" />
                <SilverGlassBauble size={19} />
              </div>
              <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.7s' }}>
                <StringMountPin />
                <div className="w-px h-4 bg-gradient-to-b from-cyan-200/80 to-cyan-100/40" />
                <StockingOrnament size={16} />
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.8s' }}>
                <StringMountPin />
                <div className="w-px h-7 bg-gradient-to-b from-purple-200/80 to-white/40" />
                <PatternedBaubleOrnament size={17} />
              </div>
              <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.3s' }}>
                <StringMountPin />
                <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
                <SilverGlassBauble size={16} />
              </div>
            </div>
          </div>
        </>
      )}

      {variant === 'calendar' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
            <VintageIcicleOrnament size={15} />
          </div>
        </div>
      )}

      {variant === 'form' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-4 z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <NorthStarOrnament size={16} />
          </div>
        </div>
      )}

      {hangBottom && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden xl:flex items-start justify-between w-full px-6 absolute top-full left-0 z-10"
          style={{ margin: 0 }}
        >
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.7s' }}>
              <StringMountPin />
              <div className="w-px h-8 bg-gradient-to-b from-cyan-200/80 to-white/40" />
              <StockingOrnament size={18} />
            </div>
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
              <StringMountPin />
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/75 to-cyan-100/40" />
              <SnowflakeLaceC size={21} />
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
              <StringMountPin />
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/75 to-white/40" />
              <DiamondBaubleOrnament size={16} />
            </div>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
              <StringMountPin />
              <div className="w-px h-8 bg-gradient-to-b from-purple-200/75 to-purple-200/40" />
              <PatternedBaubleOrnament size={18} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function SnowCapOverlay({
  variant,
}: {
  variant: 'leads' | 'whitelist' | 'employees' | 'requests';
}) {
  return <FrostedCardOverlay variant={variant} />;
}