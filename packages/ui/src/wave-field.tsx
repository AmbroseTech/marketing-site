"use client";

import { useEffect, useRef, useState } from "react";

export type EffectsMode = "high" | "low" | "off";
export type RippleEventDetail = { x: number; y: number; intensity?: number };

export type EffectsCapabilities = {
  reducedMotion: boolean;
  saveData: boolean;
  slowConnection: boolean;
  batterySaver: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  webgl: boolean;
};

export type ActiveRipple = { x: number; y: number; startedAt: number; intensity: number };

export function chooseEffectsMode(capabilities: EffectsCapabilities): EffectsMode {
  if (capabilities.reducedMotion || !capabilities.webgl) return "off";
  if (
    capabilities.saveData ||
    capabilities.slowConnection ||
    capabilities.batterySaver ||
    (capabilities.deviceMemory !== undefined && capabilities.deviceMemory <= 4) ||
    (capabilities.hardwareConcurrency !== undefined && capabilities.hardwareConcurrency <= 4)
  ) {
    return "low";
  }
  return "high";
}

export function normalizedPointer(x: number, y: number, width: number, height: number) {
  return {
    x: Math.max(0, Math.min(1, x / Math.max(1, width))),
    y: Math.max(0, Math.min(1, y / Math.max(1, height)))
  };
}

export function addActiveRipple(
  ripples: ActiveRipple[],
  ripple: ActiveRipple,
  limit = 8
): ActiveRipple[] {
  return [...ripples, ripple].slice(-limit);
}

export function listenForWaveRipples(
  target: EventTarget,
  getBounds: () => { width: number; height: number },
  onRipple: (ripple: RippleEventDetail) => void
) {
  const pointer = (event: Event) => {
    const pointerEvent = event as Event & { clientX?: number; clientY?: number };
    if (typeof pointerEvent.clientX !== "number" || typeof pointerEvent.clientY !== "number") return;
    const point = normalizedPointer(pointerEvent.clientX, pointerEvent.clientY, getBounds().width, getBounds().height);
    onRipple({ ...point, intensity: 1 });
  };

  const keyboardClick = (event: Event) => {
    const clickEvent = event as Event & { detail?: number; clientX?: number; clientY?: number };
    // Pointer clicks already emit pointerup. A click with detail=0 is keyboard activation.
    if (clickEvent.detail !== 0) return;
    const width = getBounds().width;
    const height = getBounds().height;
    const point = normalizedPointer(clickEvent.clientX ?? width / 2, clickEvent.clientY ?? height / 2, width, height);
    onRipple({ ...point, intensity: 1 });
  };

  const custom = (event: Event) => {
    const detail = (event as CustomEvent<RippleEventDetail>).detail;
    if (!detail || !Number.isFinite(detail.x) || !Number.isFinite(detail.y)) return;
    onRipple({
      x: Math.max(0, Math.min(1, detail.x)),
      y: Math.max(0, Math.min(1, detail.y)),
      intensity: Math.max(0.5, Math.min(2.5, detail.intensity ?? 1.8))
    });
  };

  target.addEventListener("pointerup", pointer, { capture: true, passive: true });
  target.addEventListener("click", keyboardClick, { capture: true, passive: true });
  target.addEventListener("proofbase:ripple", custom as EventListener);
  return () => {
    target.removeEventListener("pointerup", pointer, true);
    target.removeEventListener("click", keyboardClick, true);
    target.removeEventListener("proofbase:ripple", custom as EventListener);
  };
}

export function emitWaveRipple(detail: RippleEventDetail, target: EventTarget = window) {
  target.dispatchEvent(new CustomEvent<RippleEventDetail>("proofbase:ripple", { detail }));
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uIntensity;
uniform float uRippleCount;
uniform vec4 uRipples[8];

void main() {
  vec2 uv = vUv;
  vec2 p = uv - 0.5;
  p.x *= uResolution.x / max(1.0, uResolution.y);
  vec2 pointer = uPointer - 0.5;
  pointer.x *= uResolution.x / max(1.0, uResolution.y);
  float pointerPull = exp(-length(p - pointer) * 2.2) * 0.025;
  float rippleForce = 0.0;
  float rippleGlow = 0.0;
  for (int i = 0; i < 8; i++) {
    if (float(i) < uRippleCount) {
      vec4 ripple = uRipples[i];
      vec2 center = ripple.xy - 0.5;
      center.x *= uResolution.x / max(1.0, uResolution.y);
      float age = max(0.0, uTime - ripple.z);
      float distanceFromCenter = length(p - center);
      float radius = age * 0.38;
      float ring = exp(-pow((distanceFromCenter - radius) * 48.0, 2.0)) * max(0.0, 1.0 - age / 1.55);
      rippleForce += ring * 0.018 * ripple.w;
      rippleGlow += ring * ripple.w;
    }
  }
  float t = uTime * 0.18;
  vec3 color = vec3(0.012, 0.022, 0.055);
  float glow = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float base = -0.33 + fi * 0.16;
    float wave = sin(p.x * (2.6 + fi * 0.35) + t + fi * 1.2) * (0.055 + fi * 0.003);
    wave += sin(p.x * 5.2 - t * 0.75 + fi) * 0.012;
    float distanceToLine = abs(p.y - base - wave - pointerPull - rippleForce);
    float line = exp(-distanceToLine * 72.0);
    float halo = exp(-distanceToLine * 14.0);
    vec3 lineColor = fi < 1.5 ? vec3(0.08, 0.84, 1.0) : (fi < 3.2 ? vec3(0.53, 0.32, 1.0) : vec3(1.0, 0.24, 0.68));
    color += lineColor * (line * 0.42 + halo * 0.08) * uIntensity;
    glow += line * 0.6;
  }
  color += vec3(0.02, 0.15, 0.3) * exp(-length(p - pointer) * 3.5) * 0.1;
  color += vec3(0.14, 0.45, 0.9) * rippleGlow * 0.12;
  float vignette = smoothstep(1.2, 0.15, length(p));
  color *= 0.62 + vignette * 0.38;
  gl_FragColor = vec4(min(color, vec3(1.0)), 1.0);
}`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create WebGL shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Shader compilation failed";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function readCapabilities(webgl: boolean): EffectsCapabilities {
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  const connection = nav.connection;
  return {
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: connection?.saveData ?? false,
    slowConnection: ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? ""),
    batterySaver: false,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    webgl
  };
}

function storedMode(): EffectsMode | "auto" {
  const value = window.localStorage.getItem("proofbase-effects-mode");
  return value === "high" || value === "low" || value === "off" ? value : "auto";
}

export function WaveField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<EffectsMode | "auto">("auto");
  const modeRef = useRef<EffectsMode>("off");
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const ripplesRef = useRef<ActiveRipple[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    } catch {
      gl = null;
    }
    const fallback = !gl;
    const capabilities = readCapabilities(!fallback);
    const selected = storedMode();
    const automatic = chooseEffectsMode(capabilities);
    modeRef.current = selected === "auto" ? automatic : selected;
    setMode(selected);
    if (fallback || modeRef.current === "off") return;

    const context = gl!;
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let animationFrame = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let windowScale = modeRef.current === "low" ? 0.62 : 1;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let pointerTarget = { x: 0.5, y: 0.5 };
    const startedAt = performance.now();
    const uniforms: Record<string, WebGLUniformLocation | null> = {};

    try {
      const vertex = compileShader(context, context.VERTEX_SHADER, VERTEX_SHADER);
      const fragment = compileShader(context, context.FRAGMENT_SHADER, FRAGMENT_SHADER);
      program = context.createProgram();
      if (!program) throw new Error("Unable to create WebGL program");
      context.attachShader(program, vertex);
      context.attachShader(program, fragment);
      context.linkProgram(program);
      context.deleteShader(vertex);
      context.deleteShader(fragment);
      if (!context.getProgramParameter(program, context.LINK_STATUS)) throw new Error("Unable to link WebGL program");
      context.useProgram(program);
      buffer = context.createBuffer();
      if (!buffer) throw new Error("Unable to create WebGL buffer");
      context.bindBuffer(context.ARRAY_BUFFER, buffer);
      context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), context.STATIC_DRAW);
      const position = context.getAttribLocation(program, "aPosition");
      context.enableVertexAttribArray(position);
      context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);
      for (const name of ["uResolution", "uPointer", "uTime", "uIntensity", "uRippleCount", ...Array.from({ length: 8 }, (_, index) => `uRipples[${index}]`)]) {
        uniforms[name] = context.getUniformLocation(program, name);
      }
    } catch {
      modeRef.current = "off";
      return;
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(window.innerWidth * dpr * windowScale));
      const height = Math.max(1, Math.floor(window.innerHeight * dpr * windowScale));
      canvas.width = width;
      canvas.height = height;
      context.viewport(0, 0, width, height);
    };
    const pointerMove = (event: PointerEvent) => {
      pointerTarget = { x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight };
    };
    const addRipple = (detail: RippleEventDetail) => {
      ripplesRef.current = addActiveRipple(ripplesRef.current, {
        x: detail.x,
        y: detail.y,
        startedAt: (performance.now() - startedAt) / 1000,
        intensity: detail.intensity ?? 1
      });
    };
    const stopRippleListening = listenForWaveRipples(window, () => ({ width: window.innerWidth, height: window.innerHeight }), addRipple);
    const onMode = (event: Event) => {
      const detail = (event as CustomEvent<EffectsMode | "auto">).detail;
      const next = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "off"
        : detail === "auto" ? automatic : detail;
      modeRef.current = next;
      if (next === "off") {
        cancelAnimationFrame(animationFrame);
        context.clearColor(0.016, 0.028, 0.065, 1);
        context.clear(context.COLOR_BUFFER_BIT);
      } else {
        windowScale = next === "low" ? Math.min(windowScale, 0.62) : 1;
        resize();
        if (!document.hidden) animationFrame = requestAnimationFrame(draw);
      }
    };
    const visibility = () => {
      if (document.hidden) cancelAnimationFrame(animationFrame);
      else if (modeRef.current !== "off") animationFrame = requestAnimationFrame(draw);
    };
    const draw = (now: number) => {
      if (document.hidden || modeRef.current === "off") return;
      if (lastFrame && now - lastFrame < 1000 / 35) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }
      if (lastFrame && now - lastFrame > 25) slowFrames += 1;
      else slowFrames = Math.max(0, slowFrames - 2);
      lastFrame = now;
      if (slowFrames > 24 && windowScale > 0.42) {
        windowScale = Math.max(0.42, windowScale * 0.78);
        slowFrames = 0;
        resize();
      }
      pointerRef.current.x += (pointerTarget.x - pointerRef.current.x) * 0.055;
      pointerRef.current.y += (pointerTarget.y - pointerRef.current.y) * 0.055;
      const seconds = (now - startedAt) / 1000;
      ripplesRef.current = ripplesRef.current.filter((ripple) => seconds - ripple.startedAt < 1.6);
      context.clearColor(0.012, 0.022, 0.055, 1);
      context.clear(context.COLOR_BUFFER_BIT);
      const uniform = (name: string) => uniforms[name] ?? null;
      context.uniform2f(uniform("uResolution"), canvas.width, canvas.height);
      context.uniform2f(uniform("uPointer"), pointerRef.current.x, 1 - pointerRef.current.y);
      context.uniform1f(uniform("uTime"), seconds);
      context.uniform1f(uniform("uIntensity"), modeRef.current === "low" ? 0.65 : 1);
      context.uniform1f(uniform("uRippleCount"), ripplesRef.current.length);
      for (let index = 0; index < 8; index += 1) {
        const ripple = ripplesRef.current[index];
        context.uniform4f(uniform(`uRipples[${index}]`), ripple?.x ?? 0, ripple ? 1 - ripple.y : 0, ripple?.startedAt ?? -100, ripple?.intensity ?? 0);
      }
      context.drawArrays(context.TRIANGLES, 0, 6);
      animationFrame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", pointerMove, { passive: true });
    window.addEventListener("proofbase:effects-mode", onMode);
    document.addEventListener("visibilitychange", visibility);
    animationFrame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animationFrame);
      stopRippleListening();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("proofbase:effects-mode", onMode);
      document.removeEventListener("visibilitychange", visibility);
      if (buffer) context.deleteBuffer(buffer);
      if (program) context.deleteProgram(program);
    };
  }, []);

  useEffect(() => {
    if (mode === "off") return;
    const batteryApi = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> };
    if (!batteryApi.getBattery) return;
    let active = true;
    batteryApi.getBattery().then((battery) => {
      if (!active || battery.charging || battery.level > 0.15) return;
      const preferred = storedMode();
      if (preferred === "auto") {
        modeRef.current = "low";
        window.dispatchEvent(new CustomEvent("proofbase:effects-mode", { detail: "low" }));
      }
    }).catch(() => undefined);
    return () => { active = false; };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      className="proofbase-wave-field"
      aria-hidden="true"
      tabIndex={-1}
      data-mode={mode}
    />
  );
}
