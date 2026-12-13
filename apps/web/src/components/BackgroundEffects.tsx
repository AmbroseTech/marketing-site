"use client";

import { useEffect, useState } from "react";

export function BackgroundEffects() {
  const [WaveField, setWaveField] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      import("@proofbase/ui/wave-field").then((module) => {
        if (active) setWaveField(() => module.WaveField);
      }).catch(() => undefined);
    };
    const idleWindow = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number };
    let timeout: number | undefined;
    let idleId: number | undefined;
    if (idleWindow.requestIdleCallback) idleId = idleWindow.requestIdleCallback(load, { timeout: 1600 });
    else timeout = window.setTimeout(load, 1100);
    return () => {
      active = false;
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, []);

  return WaveField ? <WaveField /> : null;
}
