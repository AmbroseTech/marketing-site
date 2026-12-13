import { describe, expect, it, vi } from "vitest";
import { addActiveRipple, chooseEffectsMode, listenForWaveRipples, normalizedPointer } from "./wave-field.js";

describe("WaveField helpers", () => {
  it("selects a lightweight or static mode for constrained devices", () => {
    const capable = { reducedMotion: false, saveData: false, slowConnection: false, batterySaver: false, deviceMemory: 8, hardwareConcurrency: 8, webgl: true };
    expect(chooseEffectsMode(capable)).toBe("high");
    expect(chooseEffectsMode({ ...capable, saveData: true })).toBe("low");
    expect(chooseEffectsMode({ ...capable, reducedMotion: true })).toBe("off");
  });

  it("normalizes pointer coordinates and bounds them to the viewport", () => {
    expect(normalizedPointer(75, 25, 100, 50)).toEqual({ x: 0.75, y: 0.5 });
    expect(normalizedPointer(150, -5, 100, 50)).toEqual({ x: 1, y: 0 });
  });

  it("fires a ripple for a pointer click and keeps rapid ripples stacked", () => {
    const target = new EventTarget();
    const onRipple = vi.fn();
    const stop = listenForWaveRipples(target, () => ({ width: 200, height: 100 }), onRipple);
    const click = Object.assign(new Event("pointerup"), { clientX: 50, clientY: 25 });
    target.dispatchEvent(click);
    expect(onRipple).toHaveBeenCalledWith({ x: 0.25, y: 0.25, intensity: 1 });
    stop();

    const ripples = Array.from({ length: 10 }, (_, i) => ({ x: i / 10, y: 0.5, startedAt: i, intensity: 1 }));
    expect(addActiveRipple(ripples, { x: 0.5, y: 0.5, startedAt: 10, intensity: 2 })).toHaveLength(8);
    expect(addActiveRipple(ripples, { x: 0.5, y: 0.5, startedAt: 10, intensity: 2 }).at(-1)?.intensity).toBe(2);
  });
});
