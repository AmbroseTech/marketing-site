# ADR 0002: Deferred, preference-aware wave field

- **Status**: Accepted
- **Date**: 2026-12-13

## Context
The product needs a shared electronic wave background with click ripples, while keeping the first paint light and respecting reduced motion, slow connections, and lower-power devices.

## Decisions
1. Render the background in one dependency-free WebGL canvas from `packages/ui`; keep it pointer-transparent and listen at the window level.
2. Load the canvas after first paint. Cap device pixel ratio at 1.5, pause it while the tab is hidden, and lower render resolution if frame delivery remains slow.
3. Choose a mode from device and browser signals by default; let a saved user choice override that default. Reduced-motion and unavailable WebGL select the static gradient.
4. Use the `proofbase:ripple` browser event for milestone moments such as scan completion or a new message, so those flows can trigger a larger ripple without coupling the UI package to application state.

## Consequences
The first v2 increment requires no new runtime dependency. The wave visual is a background enhancement; it does not carry information needed to use the app. Later milestones can reuse the ripple event from scan, messaging, and payment activation flows.
