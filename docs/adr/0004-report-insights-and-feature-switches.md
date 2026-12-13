# ADR 0004: Rule-based report insights and feature switches

Date: 2026-12-13

## Decision

- Compute report archetypes, DNA, fix ordering, buyer-readiness signals, and tone text from deterministic rules. Do not make report availability depend on Ollama.
- Re-run the existing valuation formula for fix-to-value scenarios and label the result Estimated; these scenarios are directional and are not promises.
- Show explicit unavailable states when the current scan did not save screenshots or timestamped replay events.
- Model feature modes as Off, On, Admins only, or Allowlist. Enforce parent dependencies on the server and treat `FEATURE_<KEY>=false` as a fail-closed override.
- Keep chat-related flags off by default because this repository does not yet contain the chat, upload, voice-note, or calling interfaces described by the prompt.

## Consequences and limitations

- The Prisma schema and migration describe durable feature flags, interests, and mode metadata. The current app still reads its preview state from a process-local in-memory store; database persistence and Redis pub/sub have not yet been wired into the runtime.
- Open browser sessions poll feature decisions every 2.5 seconds. This gives same-process preview updates but does not provide cross-server propagation until shared storage and Redis pub/sub are connected.
- First-impression assessment and scan replay remain unavailable until the scanner persists screenshots and event streams.
