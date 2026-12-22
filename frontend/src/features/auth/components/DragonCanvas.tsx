import React, { useEffect, useRef, useState } from 'react';
import emblem from '@/assets/emblem.png';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';

/** Largest turn towards the pointer, in radians. Small, so the emblem stays readable. */
const MAX_TURN = 0.17;
const MAX_NOD = 0.09;
const FORM_SECONDS = 3.2;

/** Resolution the emblem is sampled at, and how far its relief reaches from an edge. */
const GRID = 96;
const REACH = 6;
const POINTS_PER_CELL = 6;
/** Position (3), normal (3) and a random seed (1). */
const STRIDE = 7;

const VERTEX_SHADER = `
attribute vec3 p; attribute vec3 n; attribute float s;
uniform vec2 res, tilt, cur, at; uniform float form, size, wave, near;
varying float lit, blue, sharp, fade;
void main(){
  float a = tilt.x, b = tilt.y;
  mat3 ry = mat3(cos(a),0.,-sin(a), 0.,1.,0., sin(a),0.,cos(a));
  mat3 rx = mat3(1.,0.,0., 0.,cos(b),sin(b), 0.,-sin(b),cos(b));
  // Each point has its own start, from the tail up to the head, and eases in and out.
  float late = clamp((p.y + .85) / 1.7, 0., 1.) * .3 + s * .16;
  float k = clamp((form - late) / .54, 0., 1.); k = k * k * k * (k * (k * 6. - 15.) + 10.);
  float o = 1. - k, turn = o * (1.1 + .5 * s), r = 1. + o * (.1 + .22 * s);
  vec3 g = vec3(mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p.xy * r, p.z + o * (sin(s * 133.) * .8));
  g.xy += vec2(sin(s * 91. + form * 2.), cos(s * 57. + form * 2.)) * o * .12;
  vec3 q = rx * ry * g, m = rx * ry * n;
  float z = 2.9 - q.z; vec2 asp = res.x > res.y ? vec2(res.y / res.x, 1.) : vec2(1., res.x / res.y);
  vec2 c = q.xy * 2.5 / z;
  vec2 d = c - cur / asp; float f = exp(-dot(d, d) * 40.) * near;
  c += normalize(d + .0001) * f * (.03 + .07 * s);
  float w = length(c - at / asp); c += normalize(c - at / asp + .0001) * wave * .22 * exp(-pow((w - (1. - wave) * 1.7) * 5., 2.)) * (.4 + s);
  gl_Position = vec4(c * asp, (z - 2.9) * .25, 1.);
  gl_PointSize = size * (2.9 / z) * (.75 + .5 * s) * (1.15 + 3.4 * o);
  sharp = k; fade = smoothstep(0., .4, clamp((form - late) / .54, 0., 1.)) * mix(.16, 1., k * k);
  vec3 light = normalize(vec3(cur * 1.3 * near + vec2(.25, .3) * (1. - near), .85));
  lit = max(dot(normalize(m), light), 0.); blue = clamp(pow(lit, 5.) * .95 + f * .9 + wave * .3, 0., 1.) * k;
}`;
const FRAGMENT_SHADER = `
precision mediump float; varying float lit, blue, sharp, fade; uniform vec3 ink, back, brand;
void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  float a = (1. - smoothstep(sharp * .72, 1., d)) * fade; if (a < .004) discard;
  gl_FragColor = vec4(mix(mix(back, ink, .16 + .84 * lit), brand, blue) * a, a);
}`;

/** Raises the flat artwork: the further a point is from an edge, the higher it sits. */
async function buildPoints(): Promise<Float32Array> {
  const image = new Image();
  image.src = emblem;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, GRID, GRID);
  const pixels = context.getImageData(0, 0, GRID, GRID).data;
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < GRID && y < GRID && pixels[(y * GRID + x) * 4 + 3] > 120;

  const cells: [number, number][] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) if (inside(x, y)) cells.push([x, y]);
  }

  const heights = new Float32Array(GRID * GRID);
  for (const [x, y] of cells) {
    let nearest = REACH * REACH;
    for (let dy = -REACH; dy <= REACH; dy++) {
      for (let dx = -REACH; dx <= REACH; dx++) {
        const distance = dx * dx + dy * dy;
        if (distance < nearest && !inside(x + dx, y + dy)) nearest = distance;
      }
    }
    heights[y * GRID + x] = Math.sqrt(Math.sqrt(nearest)) * 0.062;
  }
  const limit = (value: number) => Math.min(GRID - 1, Math.max(0, value));
  const height = (x: number, y: number) => heights[limit(y) * GRID + limit(x)];

  const points: number[][] = [];
  for (const [x, y] of cells) {
    const slopeX = (height(x + 1, y) - height(x - 1, y)) * GRID * 0.36;
    const slopeY = (height(x, y - 1) - height(x, y + 1)) * GRID * 0.36;
    const length = Math.hypot(slopeX, slopeY, 1);
    for (let n = 0; n < POINTS_PER_CELL; n++) {
      const side = n < 4 ? 1 : -1;
      points.push([
        ((x + Math.random()) / GRID - 0.5) * 1.75,
        (0.5 - (y + Math.random()) / GRID) * 1.75,
        side * height(x, y),
        -slopeX / length,
        -slopeY / length,
        side / length,
        Math.random(),
      ]);
    }
  }
  // Back to front, so soft points blend correctly. The turn is small enough to keep this order.
  points.sort((a, b) => a[2] - b[2]);
  return new Float32Array(points.flat());
}

/** The current value of a colour token as three numbers from 0 to 1. */
function readColor(host: HTMLElement, token: string): number[] {
  const probe = document.createElement('i');
  probe.style.color = `var(--${token})`;
  host.append(probe);
  const channels = getComputedStyle(probe).color.match(/[\d.]+/g) ?? [];
  probe.remove();
  return channels.slice(0, 3).map((channel) => Number(channel) / 255);
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Draws until everything is at rest, then stops until the pointer, size or theme changes. */
function start(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, program: WebGLProgram) {
  const host = canvas.parentElement!;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uniform = (name: string) => gl.getUniformLocation(program, name);

  let frame = 0;
  let stopped = false;
  let count = 0;
  let elapsed = reducedMotion ? FORM_SECONDS : 0;
  let last = 0;
  let near = 0;
  let nearTarget = 0;
  let wave = 0;
  const target = [0, 0];
  const turn = [0, 0];
  const speed = [0, 0];
  const pointer = [0.25, 0.3];
  const light = [0.25, 0.3];
  const hit = [0, 0];

  const updateColors = () => {
    const background = readColor(host, 'background');
    const shade = readColor(host, 'muted-foreground').map(
      (channel, i) => channel * 0.45 + background[i] * 0.55
    );
    gl.uniform3fv(uniform('ink'), readColor(host, 'foreground'));
    gl.uniform3fv(uniform('back'), shade);
    gl.uniform3fv(uniform('brand'), readColor(host, 'primary'));
  };

  const draw = (now: number) => {
    frame = 0;
    if (stopped || !count) return;
    const dt = last ? Math.min(0.034, (now - last) / 1000) : 0;
    last = now;
    elapsed = Math.min(FORM_SECONDS, elapsed + dt);

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);

    const formed = elapsed >= FORM_SECONDS;
    let motion = wave;
    if (formed) {
      const ease = 1 - Math.exp(-dt * 5);
      for (const i of [0, 1]) {
        // A damped spring, so the turn never starts or stops with a jerk.
        speed[i] += ((target[i] - turn[i]) * 14 - speed[i] * 7.5) * dt;
        turn[i] += speed[i] * dt;
        const gap = pointer[i] - light[i];
        light[i] += gap * ease;
        motion = Math.max(motion, Math.abs(target[i] - turn[i]), Math.abs(speed[i]), Math.abs(gap));
      }
      motion = Math.max(motion, Math.abs(nearTarget - near));
      near += (nearTarget - near) * ease;
      wave = Math.max(0, wave - dt * 0.9);
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniform('res'), width, height);
    gl.uniform2f(uniform('tilt'), turn[0] * MAX_TURN, -turn[1] * MAX_NOD);
    gl.uniform2fv(uniform('cur'), light);
    gl.uniform2fv(uniform('at'), hit);
    gl.uniform1f(uniform('near'), near);
    gl.uniform1f(uniform('wave'), wave);
    gl.uniform1f(uniform('form'), elapsed / FORM_SECONDS);
    gl.uniform1f(uniform('size'), Math.max(1.5 * ratio, Math.min(width, height) * 0.006));
    gl.drawArrays(gl.POINTS, 0, count);

    if (!reducedMotion && (!formed || motion > 0.002)) frame = requestAnimationFrame(draw);
    else last = 0;
  };
  const wake = () => {
    if (!frame && !stopped && count) frame = requestAnimationFrame(draw);
  };

  const clamp = (value: number) => Math.max(-1, Math.min(1, value));
  const onMove = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pointer[0] = ((event.clientX - box.left) / box.width) * 2 - 1;
    pointer[1] = 1 - ((event.clientY - box.top) / box.height) * 2;
    target[0] = clamp(pointer[0]);
    target[1] = clamp(pointer[1]);
    nearTarget = pointer.every((value) => Math.abs(value) <= 1) ? 1 : 0;
    wake();
  };
  const onLeave = () => {
    target[0] = target[1] = nearTarget = 0;
    wake();
  };
  const onDown = () => {
    if (elapsed < FORM_SECONDS) return;
    hit[0] = pointer[0];
    hit[1] = pointer[1];
    wave = 1;
    wake();
  };

  const onResize = new ResizeObserver(wake);
  const onTheme = new MutationObserver(() => {
    updateColors();
    wake();
  });
  onResize.observe(canvas);
  onTheme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (!reducedMotion) {
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
  }

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const buffer = gl.createBuffer();
  void buildPoints().then((points) => {
    if (stopped) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    for (const [name, size, offset] of [['p', 3, 0], ['n', 3, 12], ['s', 1, 24]] as const) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, STRIDE * 4, offset);
    }
    count = points.length / STRIDE;
    updateColors();
    wake();
  });

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    onResize.disconnect();
    onTheme.disconnect();
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    host.removeEventListener('pointerdown', onDown);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
}

/** The emblem built from points. It forms once, then turns slightly towards the pointer. */
export const DragonCanvas: React.FC<{ className?: string }> = ({ className }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true });
    const program = gl && createProgram(gl);
    if (!gl || !program) {
      setSupported(false);
      return;
    }
    return start(canvas, gl, program);
  }, []);

  if (!supported) {
    return (
      <div className={cn('flex items-center justify-center', className)}>
        <Logo className="size-80" />
      </div>
    );
  }
  return <canvas ref={ref} aria-hidden="true" className={className} />;
};
