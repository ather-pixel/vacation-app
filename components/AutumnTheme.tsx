'use client';

import React, { useEffect, useRef, useState } from 'react';
import './seasons-trees.css';

interface AutumnLeaf {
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
  tilt: number;
  tiltSpeed: number;
  fromTree: boolean;
  age: number;
  maxAge: number;
}

interface GoldenMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  freq: number;
  swayAmp: number;
  hue: 'gold' | 'copper';
}

interface TreeZone {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  groundY: number;
}

export type TreePlacement = 'calendar' | 'admin' | 'auth' | 'none';

const AUTUMN_SPARKLES = [
  { left: '9%', bottom: '18%', size: 2.3, delay: '0.4s', color: '#fbbf24' },
  { left: '24%', bottom: '16%', size: 2.1, delay: '1.5s', color: '#fb923c' },
  { left: '41%', bottom: '14%', size: 2.4, delay: '0.9s', color: '#fde68a' },
  { left: '58%', bottom: '16%', size: 2.2, delay: '2.1s', color: '#f87171' },
  { left: '75%', bottom: '20%', size: 2.5, delay: '0.7s', color: '#fbbf24' },
  { left: '90%', bottom: '22%', size: 2.3, delay: '1.8s', color: '#fb923c' },
];

const TREE_GLINTS = [
  { left: '48%', top: '18%', size: 3.2, delay: '0.3s', color: '#fde68a' },
  { left: '32%', top: '30%', size: 2.8, delay: '1.2s', color: '#fb923c' },
  { left: '62%', top: '26%', size: 3.0, delay: '2.0s', color: '#fbbf24' },
  { left: '42%', top: '44%', size: 2.6, delay: '0.8s', color: '#f87171' },
  { left: '66%', top: '46%', size: 2.9, delay: '1.7s', color: '#fde68a' },
];

/* ============================================================================
-  WEBGL / GLSL ШЕЙДЕР ОСІННЬОГО СЕРПАНКУ (МІДЬ, ЗОЛОТО, БОРДО)
- ========================================================================== */

const AUTUMN_VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const AUTUMN_FRAG = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;

const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

float hash21(vec2 p) {
  p = fract(p * vec2(125.7, 389.3));
  p += dot(p, p + 41.8);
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
    p = ROT * p * 2.03 + vec2(15.2, 27.4);
    amp *= 0.5;
  }
  return v;
}

float fbm4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = ROT * p * 2.01 + vec2(11.6, 24.3);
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
  q.x = fbm3(flow * scale + vec2(seed, seed * 1.48) + vec2(t * 0.016, -t * 0.010));
  q.y = fbm3(flow * scale + vec2(4.4 + seed, 2.1) + vec2(-t * 0.014, t * 0.018));

  float field = fbm4(vec2(flow.x * scale * 0.64, flow.y * scale * 1.2) + 1.55 * q);
  float wispy = smoothstep(0.40, 0.85, field);
  float env = smoothstep(0.26, 0.72, fbm3(dir * 0.50 + vec2(-t * speed * 0.28 + seed * 2.3, t * 0.011)));

  return wispy * env;
}

float bokehLayer(vec2 uv, float scale, float t, float speedY, float windX, float sizeBase, float softEdge, float seed) {
  vec2 p = uv * scale;
  p.y += t * speedY;
  p.x -= t * windX + sin(t * 0.17 + seed) * 0.30;

  vec2 gv = fract(p) - 0.5;
  vec2 id = floor(p);
  float h1 = hash21(id + seed);
  float h2 = hash21(id + seed + 16.7);
  float h3 = hash21(id + seed + 43.2);
  if (h3 < 0.56) return 0.0;

  vec2 offs = vec2(sin(t * (0.42 + h1) + h2 * 6.2831) * 0.17, cos(t * (0.36 + h2) + h1 * 6.2831) * 0.14);
  float d = length(gv - offs);
  float r = sizeBase * (0.55 + h2 * 0.70);
  float m = smoothstep(r + softEdge, r * 0.15, d);
  float pulse = 0.52 + 0.48 * sin(t * (0.8 + h1 * 1.25) + h3 * 6.2831);
  return m * pulse;
}

void main() {
  vec2 res = max(u_res, vec2(1.0));
  vec2 st = gl_FragCoord.xy / res;
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float t = u_time;

  // Глибокий темно-коричневий / графіт (#120E10)
  vec3 col = mix(vec3(0.071, 0.051, 0.056), vec3(0.048, 0.036, 0.052), st.y);

  // Золотисте верхнє сяйво, мідний відблиск справа (біля клена), бордо зліва
  vec2 dTop = vec2(st.x - 0.5, st.y - 1.02) * vec2(1.3, 2.2);
  float topGold = exp(-dot(dTop, dTop));

  vec2 dCopper = vec2(st.x - 0.88, st.y - 0.30) * vec2(1.75, 1.95);
  float rightCopper = exp(-dot(dCopper, dCopper));

  vec2 dWine = vec2(st.x - 0.10, st.y - 0.24) * vec2(1.9, 2.15);
  float leftWine = exp(-dot(dWine, dWine));

  col += vec3(0.145, 0.078, 0.032) * topGold * 0.52;
  col += vec3(0.215, 0.095, 0.038) * rightCopper * 0.55;
  col += vec3(0.135, 0.036, 0.062) * leftWine * 0.52;

  // Повільні стрічки осіннього серпанку
  float m1 = mistRibbon(uv, t, -0.16, 2.45, 1.02, 0.030, 1.7);
  float m2 = mistRibbon(uv + vec2(0.32, -0.14), t, 0.11, 2.85, 1.38, -0.024, 6.2);

  float centerMask = mix(0.60, 1.0, smoothstep(0.0, 0.58, length((st - 0.5) * vec2(1.1, 1.4))));
  col += vec3(0.88, 0.58, 0.36) * m1 * 0.13 * centerMask;
  col += vec3(0.72, 0.42, 0.46) * m2 * 0.08 * centerMask;

  // Легкий низовий туман, що стелиться над осіннім схилом
  float groundMask = smoothstep(0.34, 0.04, st.y);
  float groundNoise = fbm3(vec2(uv.x * 1.4 - t * 0.024, st.y * 5.2 + t * 0.01));
  col += vec3(0.68, 0.46, 0.34) * smoothstep(0.36, 0.85, groundNoise) * groundMask * 0.11;

  // Повільні золотисто-мідні пилинки / боке
  float moteFine = bokehLayer(uv, 15.5, t, 0.065, 0.12, 0.030, 0.035, 3.8);
  float moteFar = bokehLayer(uv, 5.2, t, 0.040, 0.08, 0.078, 0.095, 12.1);

  col += vec3(0.98, 0.78, 0.48) * moteFine * 0.22;
  col += vec3(0.92, 0.56, 0.36) * moteFar * 0.12;

  float vig = 1.0 - smoothstep(0.58, 1.28, length(st - 0.5) * 1.15);
  col *= mix(0.82, 1.0, max(vig, 0.0));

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

function createLeafSprite(variant: 0 | 1 | 2, soft: boolean): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;

  g.translate(size / 2, size / 2);
  if (soft) {
    g.filter = 'blur(1.4px)';
  }

  const grad = g.createRadialGradient(-4, -6, 2, 0, 0, 26);

  if (variant === 0) {
    // Кленовий золотисто-бурштиновий листок
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
    grad.addColorStop(0.55, 'rgba(245, 158, 11, 0.92)');
    grad.addColorStop(1, 'rgba(180, 83, 9, 0.72)');
    g.fillStyle = grad;

    g.beginPath();
    g.moveTo(0, 20);
    g.lineTo(-3, 12);
    g.lineTo(-15, 11);
    g.lineTo(-11, 3);
    g.lineTo(-21, -2);
    g.lineTo(-10, -7);
    g.lineTo(-12, -16);
    g.lineTo(-4, -10);
    g.lineTo(0, -24);
    g.lineTo(4, -10);
    g.lineTo(12, -16);
    g.lineTo(10, -7);
    g.lineTo(21, -2);
    g.lineTo(11, 3);
    g.lineTo(15, 11);
    g.lineTo(3, 12);
    g.closePath();
    g.fill();

    // Черешок і прожилки
    g.strokeStyle = 'rgba(120, 53, 15, 0.6)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(0, 25);
    g.lineTo(0, -16);
    g.moveTo(0, 6);
    g.lineTo(-11, -1);
    g.moveTo(0, 6);
    g.lineTo(11, -1);
    g.stroke();
  } else if (variant === 1) {
    // Мідно-рудий дубовий листок
    grad.addColorStop(0, 'rgba(253, 186, 116, 0.95)');
    grad.addColorStop(0.55, 'rgba(234, 88, 12, 0.90)');
    grad.addColorStop(1, 'rgba(154, 52, 18, 0.70)');
    g.fillStyle = grad;

    g.beginPath();
    g.moveTo(0, 21);
    g.bezierCurveTo(-10, 18, -14, 10, -8, 5);
    g.bezierCurveTo(-17, 1, -16, -9, -7, -11);
    g.bezierCurveTo(-11, -19, -5, -24, 0, -23);
    g.bezierCurveTo(5, -24, 11, -19, 7, -11);
    g.bezierCurveTo(16, -9, 17, 1, 8, 5);
    g.bezierCurveTo(14, 10, 10, 18, 0, 21);
    g.closePath();
    g.fill();

    g.strokeStyle = 'rgba(124, 45, 18, 0.58)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(0, 25);
    g.lineTo(0, -18);
    g.stroke();
  } else {
    // Багряно-винний березовий/витягнутий листок
    grad.addColorStop(0, 'rgba(252, 165, 165, 0.92)');
    grad.addColorStop(0.5, 'rgba(220, 38, 38, 0.88)');
    grad.addColorStop(1, 'rgba(127, 29, 29, 0.68)');
    g.fillStyle = grad;

    g.beginPath();
    g.moveTo(0, 20);
    g.bezierCurveTo(-16, 10, -16, -8, 0, -23);
    g.bezierCurveTo(16, -8, 16, 10, 0, 20);
    g.closePath();
    g.fill();

    g.strokeStyle = 'rgba(127, 29, 29, 0.55)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(0, 25);
    g.lineTo(0, -17);
    g.moveTo(0, 6);
    g.lineTo(-6, 0);
    g.moveTo(0, -2);
    g.lineTo(6, -8);
    g.stroke();
  }

  return c;
}

export function AutumnBackground() {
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
      vertShader = compileShader(gl, gl.VERTEX_SHADER, AUTUMN_VERT);
      fragShader = compileShader(gl, gl.FRAGMENT_SHADER, AUTUMN_FRAG);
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
    const crispLeaves = [createLeafSprite(0, false), createLeafSprite(1, false), createLeafSprite(2, false)];
    const softLeaves = [createLeafSprite(0, true), createLeafSprite(1, true), createLeafSprite(2, true)];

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

    // Визначаємо координати крони дуба праворуч; якщо дерево приховане — беремо праву сторону екрана
    const getTreeZone = (): TreeZone => {
      const el = document.querySelector('.season-tree-slot--autumn') as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        const rawYMin = Math.max(-20, rect.top + rect.height * 0.14);
        const rawYMax = Math.min(height - 30, rect.top + rect.height * 0.62);
        if (rect.width > 40 && rect.height > 40 && rawYMax > rawYMin + 20) {
          return {
            xMin: rect.left + rect.width * 0.08,
            xMax: rect.right - rect.width * 0.04,
            yMin: rawYMin,
            yMax: rawYMax,
            groundY: Math.min(height + 24, rect.bottom + 8),
          };
        }
      }
      return {
        xMin: width * 0.58,
        xMax: width * 0.98,
        yMin: -30,
        yMax: Math.max(20, height * 0.35),
        groundY: height + 24,
      };
    };

    const spawnLeaf = (lf: AutumnLeaf, zone: TreeZone, scatterOnInit: boolean) => {
      if (lf.fromTree) {
        lf.x = zone.xMin + Math.random() * Math.max(1, zone.xMax - zone.xMin);
        lf.y = zone.yMin + Math.random() * Math.max(1, zone.yMax - zone.yMin);
        if (scatterOnInit) {
          const progress = Math.random();
          lf.x -= progress * Math.min(220, width * 0.16);
          lf.y += progress * Math.max(0, zone.groundY - lf.y) * 0.78;
        }
        // Плавно відривається від дерева вліво і вниз
        lf.speedX = -(10 + Math.random() * 18);
        lf.speedY = 18 + Math.random() * 24;
      } else {
        // Легке фонове листя у правій половині неба
        lf.x = width * (0.48 + Math.random() * 0.54);
        lf.y = scatterOnInit ? Math.random() * height : -lf.size - Math.random() * 40;
        lf.speedX = -(6 + Math.random() * 14);
        lf.speedY = 14 + Math.random() * 20;
      }
      lf.maxAge = 5.5 + Math.random() * 4.5;
      lf.age = scatterOnInit ? lf.maxAge * (0.2 + Math.random() * 0.55) : 0;
      lf.rot = Math.random() * Math.PI * 2;
      lf.tilt = Math.random() * Math.PI * 2;
    };

    const isMobileInit = width < 768;
    const leafCount = isMobileInit ? 12 : 24;
    const moteCount = isMobileInit ? 7 : 12;
    const initZone = getTreeZone();

    const leaves: AutumnLeaf[] = Array.from({ length: leafCount }, (_, i) => {
      const blurred = i % 3 === 1;
      const leaf: AutumnLeaf = {
        x: 0,
        y: 0,
        size: blurred ? 18 + Math.random() * 14 : 15 + Math.random() * 14,
        variant: (i % 3) as 0 | 1 | 2,
        blurred,
        speedX: -12,
        speedY: 20,
        swayFreq: 0.45 + Math.random() * 0.65,
        swayAmp: 14 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        opacity: blurred ? 0.26 + Math.random() * 0.16 : 0.44 + Math.random() * 0.32,
        rot: 0,
        rotSpeed: (Math.random() - 0.5) * 1.25,
        tilt: 0,
        tiltSpeed: 0.8 + Math.random() * 1.2,
        fromTree: i % 4 !== 0, // ~75% листя сиплеться прямо з дуба
        age: 0,
        maxAge: 7,
      };
      spawnLeaf(leaf, initZone, true);
      return leaf;
    });

    const motes: GoldenMote[] = Array.from({ length: moteCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 6 + Math.random() * 10,
      vy: 4 + Math.random() * 8,
      radius: 1.5 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      freq: 0.7 + Math.random() * 1.1,
      swayAmp: 5 + Math.random() * 9,
      hue: i % 2 === 0 ? 'gold' : 'copper',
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
        const treeZone = getTreeZone();
        const globalWindX = 6 * Math.sin(timeSec * 0.18) + 4 * Math.cos(timeSec * 0.09 + 1.4);

        for (const lf of leaves) {
          lf.age += dt;
          const sway = Math.sin(timeSec * lf.swayFreq + lf.phase) * lf.swayAmp;
          lf.x += (lf.speedX + globalWindX + sway * 0.55) * dt;
          lf.y += lf.speedY * dt;
          lf.rot += lf.rotSpeed * dt;
          lf.tilt += lf.tiltSpeed * dt;

          const maxGround = lf.fromTree ? treeZone.groundY : height + lf.size;
          if (
            lf.age >= lf.maxAge ||
            lf.y > maxGround ||
            lf.x < -lf.size - 30 ||
            lf.x > width + lf.size + 30
          ) {
            spawnLeaf(lf, treeZone, false);
          }

          const fadeIn = Math.min(1, lf.age / 0.7);
          const fadeOutAge = Math.min(1, Math.max(0, (lf.maxAge - lf.age) / 1.1));
          const fadeOutGround = Math.min(1, Math.max(0, (maxGround - lf.y) / 75));
          const alpha = lf.opacity * fadeIn * fadeOutAge * fadeOutGround;
          if (alpha <= 0.01) continue;

          const scaleX = 0.42 + 0.58 * Math.abs(Math.cos(lf.tilt));
          const sprite = lf.blurred ? softLeaves[lf.variant] : crispLeaves[lf.variant];
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(lf.x, lf.y);
          ctx.rotate(lf.rot);
          ctx.scale(scaleX, 1);
          ctx.drawImage(sprite, -lf.size / 2, -lf.size / 2, lf.size, lf.size);
          ctx.restore();
        }

        for (const m of motes) {
          m.x += (m.vx + Math.sin(timeSec * 0.5 + m.phase) * m.swayAmp) * dt;
          m.y += (m.vy + Math.cos(timeSec * 0.45 + m.phase) * 3.0) * dt;

          if (m.y > height + 14) {
            m.y = -14;
            m.x = Math.random() * width;
          }
          if (m.x > width + 14) m.x = -14;

          const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(timeSec * m.freq + m.phase));
          const rgb = m.hue === 'gold' ? '253, 224, 71' : '251, 146, 60';
          const outerR = m.radius * 5.0;
          const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, outerR);
          grad.addColorStop(0, `rgba(${rgb}, ${0.80 * glow})`);
          grad.addColorStop(0.35, `rgba(${rgb}, ${0.26 * glow})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(m.x, m.y, outerR, 0, Math.PI * 2);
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
    <>
      <style>{`
        @keyframes autumn-twinkle {
          0%, 100% { opacity: 0.28; transform: scale(0.82); }
          50% { opacity: 0.95; transform: scale(1.2); }
        }
        @keyframes autumn-aura-breathe {
          0%, 100% { opacity: 0.58; transform: scale(0.96); }
          50% { opacity: 0.88; transform: scale(1.04); }
        }
        .autumn-dot-twinkle {
          animation: autumn-twinkle 3.8s ease-in-out infinite;
        }
        .autumn-tree-aura {
          animation: autumn-aura-breathe 5.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .autumn-dot-twinkle,
          .autumn-tree-aura {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#120E10]"
      >
        <canvas ref={glCanvasRef} className="block w-full h-full" />
        <canvas ref={particleCanvasRef} className="absolute inset-0 block w-full h-full" />
      </div>
    </>
  );
}

/* ============================================================================
-  ОСІННІЙ СХИЛ + КЛЕНОВЕ ДЕРЕВО (WebP + плавна поява)
- ========================================================================== */

export function AutumnHillBank({
  treePlacement = 'calendar',
}: {
  treePlacement?: TreePlacement;
}) {
  const [treeLoaded, setTreeLoaded] = useState(false);
  const [hillLoaded, setHillLoaded] = useState(false);
  const treeImgRef = useRef<HTMLImageElement | null>(null);

  const isAuth = treePlacement === 'auth';
  const showTree = treePlacement !== 'none';

  useEffect(() => {
    if (treeImgRef.current?.complete && treeImgRef.current.naturalWidth > 0) {
      setTreeLoaded(true);
    }
  }, [treePlacement]);

  return (
    <div
      className="pointer-events-none select-none absolute inset-x-0 z-10 overflow-visible"
      style={{ bottom: 'clamp(0px, calc(42px - 2.2vw), 42px)' }}
    >
      <div className="relative w-full aspect-[21/9]">
        {/* Дуб закріплений усередині пагорба (z-0), тому не відривається від футера при скролі */}
        {showTree && (
          <div
            className={`season-tree-slot season-tree-slot--autumn ${
              isAuth ? 'season-tree-slot--autumn-auth hidden lg:block' : 'hidden xl:block'
            }`}
          >
            <div
              className="autumn-tree-aura absolute inset-[6%_8%_14%_8%] rounded-full blur-[30px]"
              style={{
                background:
                  'radial-gradient(ellipse 56% 62% at 50% 52%, rgba(251, 146, 60, 0.20) 0%, rgba(185, 28, 28, 0.12) 56%, transparent 80%)',
              }}
            />
            <img
              ref={treeImgRef}
              src="/seasons/q4-tree.webp"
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
              TREE_GLINTS.map((sp, i) => (
                <span
                  key={i}
                  className="autumn-dot-twinkle absolute z-20 rounded-full"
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

        {/* Обгортка з overflow-hidden не дає пагорбу вилізти нижче футера */}
        <div className="absolute inset-0 z-10 overflow-hidden">
          <img
            src="/seasons/q4-hill.webp"
            alt=""
            loading="eager"
            decoding="async"
            draggable={false}
            onLoad={() => setHillLoaded(true)}
            className={`w-full h-full object-contain object-bottom block select-none transition-opacity duration-700 ${
              hillLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              filter: 'drop-shadow(0 -6px 18px rgba(251, 146, 60, 0.16))',
            }}
          />
        </div>

        {hillLoaded &&
          AUTUMN_SPARKLES.map((s, idx) => (
            <span
              key={idx}
              className="autumn-dot-twinkle absolute z-20 rounded-full"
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