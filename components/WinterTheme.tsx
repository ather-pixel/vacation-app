'use client';

import React, { useEffect, useRef, useState } from 'react';
import './seasons-trees.css';

/* Реекспорт типів та компонентів оверлеїв */
export type { FrostedVariant, SeasonKey } from './SeasonCardOverlay';
export { SeasonCardOverlay } from './SeasonCardOverlay';

import { SeasonCardOverlay, type FrostedVariant } from './SeasonCardOverlay';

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

function emitTreeBurst(x: number, y: number) {
  window.dispatchEvent(new CustomEvent('winter-tree-burst', { detail: { x, y } }));
}

/* ============================================================================
-  WEBGL / GLSL ШЕЙДЕР ШОВКОВИСТОЇ ЗАВІРЮХИ
- ========================================================================== */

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

float mistRibbon(vec2 uv, float t, float angle, float stretchY, float scale, float speed, float seed) {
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
  float env = smoothstep(0.30, 0.72, fbm3(dir * 0.58 + vec2(-t * speed * 0.34 + seed * 2.9, t * 0.018)));

  return (wispy * 0.62 + core * 0.52) * env;
}

float snowLayer(vec2 uv, float scale, float t, float speedY, float windX, float sizeBase, float softEdge, float seed) {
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
  vec2 offs = vec2(sin(t * freq + h2 * 6.2831) * 0.21, cos(t * freq * 0.78 + h1 * 6.2831) * 0.14);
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
  float boostMult = 1.0 + u_boost * 0.72;

  vec3 col = mix(vec3(0.035, 0.052, 0.094), vec3(0.052, 0.078, 0.132), st.y);

  float topGlow = exp(-dot(vec2(st.x - 0.5, st.y - 1.05) * vec2(1.3, 2.2), vec2(st.x - 0.5, st.y - 1.05) * vec2(1.3, 2.2)));
  float rightGlow = exp(-dot(vec2(st.x - 0.90, st.y - 0.28) * vec2(1.8, 2.0), vec2(st.x - 0.90, st.y - 0.28) * vec2(1.8, 2.0)));
  float leftViolet = exp(-dot(vec2(st.x - 0.08, st.y - 0.22) * vec2(1.9, 2.1), vec2(st.x - 0.08, st.y - 0.22) * vec2(1.9, 2.1)));

  col += vec3(0.025, 0.085, 0.125) * topGlow * 0.65;
  col += vec3(0.03, 0.11, 0.18) * rightGlow * (0.55 + u_boost * 0.35);
  col += vec3(0.045, 0.035, 0.11) * leftViolet * 0.45;

  float rMain = mistRibbon(uv, t, -0.34, 2.35, 1.12, 0.082, 1.3);
  float rCross = mistRibbon(uv + vec2(0.4, -0.2), t, -0.09, 2.95, 1.48, 0.115, 4.9);
  float rCounter = mistRibbon(uv + vec2(-0.3, 0.3), t, 0.23, 2.15, 0.88, -0.052, 8.7);

  float centerMask = mix(0.68, 1.0, smoothstep(0.0, 0.58, length((st - 0.5) * vec2(1.1, 1.4))));

  col += vec3(0.72, 0.86, 0.98) * rMain * 0.20 * centerMask * boostMult;
  col += vec3(0.84, 0.93, 1.0) * rCross * 0.14 * centerMask * boostMult;
  col += vec3(0.56, 0.78, 0.96) * rCounter * 0.11 * centerMask * boostMult;

  float dustFine = snowLayer(uv, 24.0, t, 0.16, 0.48, 0.038, 0.038, 2.1);
  float dustMid = snowLayer(uv, 11.5, t, 0.28, 0.36, 0.052, 0.048, 7.4);
  float bokehFar = snowLayer(uv, 4.2, t, 0.18, 0.24, 0.085, 0.095, 13.7);

  col += vec3(0.86, 0.94, 1.0) * dustFine * (0.36 + u_boost * 0.18);
  col += vec3(0.92, 0.97, 1.0) * dustMid * (0.46 + u_boost * 0.22);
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
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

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
    const crispSprites = [createCrystalSprite(0, false), createCrystalSprite(1, false), createCrystalSprite(2, false)];
    const softSprites = [createCrystalSprite(0, true), createCrystalSprite(1, true), createCrystalSprite(2, true)];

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

    let boost = 0;
    const burstParticles: BurstParticle[] = [];
    const burstPalette = ['#ffffff', '#e0f2fe', '#67e8f9', '#d8b4fe', '#f0abfc'];

    const onTreeBurst = (e: Event) => {
      if (prefersReduced) return;
      const ce = e as CustomEvent<{ x: number; y: number }>;
      const ox = ce.detail?.x ?? width * 0.85;
      const oy = ce.detail?.y ?? height * 0.72;
      boost = 1.0;

      for (let i = 0; i < 36; i++) {
        const angle = -Math.PI * 0.96 + Math.random() * Math.PI * 0.92;
        const speed = 85 + Math.random() * 195;
        burstParticles.push({
          x: ox + (Math.random() - 0.5) * 34,
          y: oy + (Math.random() - 0.5) * 28,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 45,
          size: i % 3 === 0 ? 14 + Math.random() * 9 : 3.2 + Math.random() * 3.8,
          life: 0,
          maxLife: 1.5 + Math.random() * 1.1,
          color: burstPalette[i % burstPalette.length],
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 4.2,
          isStar: i % 3 === 0,
        });
      }
    };
    window.addEventListener('winter-tree-burst', onTreeBurst);

    const renderFrame = (timeSec: number, dt: number) => {
      if (boost > 0) {
        boost = Math.max(0, boost - dt * 0.34);
      }

      if (gl && program && !contextLost) {
        gl.useProgram(program);
        gl.uniform2f(uResLoc, glCanvas.width, glCanvas.height);
        gl.uniform1f(uTimeLoc, timeSec + boost * 1.3);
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

        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const p = burstParticles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            burstParticles.splice(i, 1);
            continue;
          }
          p.vy += 125 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.rotSpeed * dt;

          const alpha = Math.pow(1 - p.life / p.maxLife, 1.25);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (p.isStar) {
            ctx.drawImage(crispSprites[i % 3], -p.size / 2, -p.size / 2, p.size, p.size);
          } else {
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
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
        @keyframes winter-tab-fade {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .winter-tab-enter {
          animation: winter-tab-fade 0.24s ease-out;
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
        @media (prefers-reduced-motion: reduce) {
          .winter-ornament-sway,
          .winter-ornament-sway-alt,
          .winter-dot-twinkle,
          .winter-tree-aura,
          .winter-tab-enter {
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
-  3D-СНІГОВИЙ НАМЕТ + ІНТЕРАКТИВНА ЯЛИНКА
- ========================================================================== */

export function WinterSnowBank({
  treePlacement = 'calendar',
}: {
  treePlacement?: TreePlacement;
}) {
  const [treeLoaded, setTreeLoaded] = useState(false);
  const [bankLoaded, setBankLoaded] = useState(false);
  const [burstActive, setBurstActive] = useState(false);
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

  const handleTreeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    emitTreeBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.42);
    setBurstActive(true);
    window.setTimeout(() => setBurstActive(false), 1200);
  };

  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 z-10 overflow-visible"
      style={{
        bottom: 'clamp(0px, calc(42px - 2.2vw), 42px)',
      }}
    >
      <div className="relative w-full aspect-[21/9]">
        {/* Інтерактивна ялинка позаду снігового намету (z-0), з кліком для салюту */}
        {showTree && (
          <button
            type="button"
            onClick={handleTreeClick}
            title="Натисни для снігового салюту"
            aria-label="Запустити святковий сніговий салют"
            className={`season-tree-slot season-tree-slot--winter pointer-events-auto cursor-pointer bg-transparent border-0 p-0 focus:outline-none transition-transform duration-300 hover:scale-[1.02] ${
              isAuth
                ? 'season-tree-slot--winter-auth hidden lg:block'
                : 'hidden xl:block'
            }`}
            style={{
              transform: burstActive ? 'scale(1.04)' : undefined,
            }}
          >
            <div
              className="winter-tree-aura absolute inset-[6%_10%_12%_10%] rounded-full blur-[30px] transition-opacity duration-500"
              style={{
                background: burstActive
                  ? 'radial-gradient(ellipse 62% 68% at 50% 56%, rgba(224, 242, 254, 0.72) 0%, rgba(103, 232, 249, 0.45) 50%, transparent 80%)'
                  : 'radial-gradient(ellipse 52% 58% at 50% 56%, rgba(103, 232, 249, 0.36) 0%, rgba(168, 85, 247, 0.2) 56%, transparent 78%)',
              }}
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 bottom-[2%] w-[78%] h-[12%] rounded-full blur-[14px]"
              style={{
                background:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(224, 242, 254, 0.72) 0%, rgba(103, 232, 249, 0.32) 45%, transparent 78%)',
              }}
            />
            <img
              ref={treeImgRef}
              src="/seasons/q1-tree.webp"
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              onLoad={() => setTreeLoaded(true)}
              className={`relative z-10 w-full h-full object-contain object-bottom block select-none transition-opacity duration-700 ${
                treeLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                WebkitMaskImage: 'linear-gradient(to top, transparent 0%, black 6%)',
                maskImage: 'linear-gradient(to top, transparent 0%, black 6%)',
              }}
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

        {/* overflow-hidden не дає нижньому краю намету вилізти за межі футера */}
        <div className="absolute inset-0 z-10 overflow-hidden">
          <img
            ref={bankImgRef}
            src="/seasons/q1-snowbank.webp"
            alt=""
            loading="eager"
            decoding="async"
            draggable={false}
            onLoad={() => setBankLoaded(true)}
            className={`w-full h-full object-contain object-bottom block select-none pointer-events-none transition-opacity duration-700 ${
              bankLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              filter: 'drop-shadow(0 -6px 18px rgba(125, 211, 252, 0.22))',
            }}
          />
        </div>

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

/* ============================================================================
-  РЕЕКСПОРТИ ІНТЕРФЕЙСУ ТА ЗАГЛУШКА
- ========================================================================== */

export function FrostedCardOverlay({
  variant,
  hangBottom = false,
}: {
  variant: FrostedVariant;
  hangBottom?: boolean;
}) {
  return <SeasonCardOverlay season="winter" variant={variant} hangBottom={hangBottom} />;
}

export function SnowCapOverlay({
  variant,
}: {
  variant: 'leads' | 'whitelist' | 'employees' | 'requests';
}) {
  return <SeasonCardOverlay season="winter" variant={variant} />;
}

export function GlowingWinterTree(_props?: { placement?: 'calendar' | 'admin' | 'auth' }) {
  return null;
}