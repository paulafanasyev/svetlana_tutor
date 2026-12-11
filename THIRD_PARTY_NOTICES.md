# Third-party notices and licensing boundaries

Copyright and permission statements in `LICENSE` apply only to original materials owned by Pavel Afanasev. They do not relicense, replace, or cancel the licenses of third-party code, fonts, images, datasets, model weights, voice recordings, SDKs, or native libraries.

## Required release checks

Before publishing or distributing a build, verify and retain:
- dependency and transitive-dependency license reports from the exact lockfile used for that build;
- upstream license and NOTICE files required by included packages;
- separate terms for downloadable or bundled AI models, voice models/recordings, and datasets;
- notices for fonts, icons, sample media, and other bundled assets;
- Android/iOS SDK and native-library notices, where applicable.

## Repository-specific notes

- **Я-Зарядка AI**: review the exact MediaPipe/runtime packages, bundled Piper/Pico voice assets, ONNX/runtime components, and any model files downloaded on first run. A package's software license does not automatically grant rights to a separately published model or voice.
- **Mobile Agent / OX**: review the pinned pnpm dependency graph and each native module, including the separately built sing-box/libbox component. The app's former package metadata declared MIT; the repository-level proprietary notice does not change the licenses of dependencies or permissions already granted for historical revisions.
- **AI English Teacher**: review the exact npm lockfile, WebLLM/model assets, teacher/avatar art, audio, video, and fonts. Model and media terms may differ from the code package license.

## AI English Teacher — development-only natural voices (Piper), added 2026-10-15

The real Piper runtime is available only in an explicitly opted-in Vite development server (`VITE_ENABLE_PIPER_TTS=true`). Every `vite build` aliases `@mintplex-labs/piper-tts-web` to a no-network stub, and the loader fails closed. Web and mobile CI scan the built `dist` for known Piper runtime and model-fetch references. Browser/system TTS remains available in application builds.

Development runtime components:
- `@mintplex-labs/piper-tts-web` 1.0.5 — MIT (fork of `@diffusionstudio/vits-web`).
- `onnxruntime-web` 1.18.0 — MIT. Its WebAssembly files are fetched at runtime from `cdnjs.cloudflare.com`.
- Piper phonemizer WebAssembly (`@diffusionstudio/piper-wasm`, built from **espeak-ng — GPL-3.0**) is fetched from `cdn.jsdelivr.net` only when the development runtime is explicitly enabled. Obtain written legal review before enabling or distributing this runtime with the proprietary app. The production-build guard is a technical mitigation, not a legal opinion.

Voice models (downloaded on first use from `huggingface.co/diffusionstudio/piper-voices`, mirror of `rhasspy/piper-voices`; licenses per MODEL_CARD):

| Voice | Teacher | License |
|---|---|---|
| `en_US-kristin-medium` | Светлана (EN) | Public domain (LibriVox) |
| `en_GB-cori-medium` | Ольга (EN) | Public domain (LibriVox) |
| `en_US-joe-medium` | Дмитрий (EN) | CC0 |
| `en_GB-northern_english_male-medium` | Алексей (EN) | CC BY-SA 4.0 — attribution shown in Settings; share-alike applies to modified models |
| `ru_RU-dmitri-medium` | Дмитрий (RU) | CC0 |
| `ru_RU-denis-medium` | Алексей (RU) | CC0 |

Deliberately **not** used: `hfc_female`, `hfc_male`, `ryan`, `ruslan` (CC BY-NC-SA, non-commercial), `irina` and `amy` (license unknown/unresolved). There is no cleanly licensed female Russian Piper voice, so Светлана and Ольга speak Russian with the browser/system voice.

## Audit status

The Piper runtime is excluded from application builds by a Vite alias, a runtime guard, and CI bundle scans. This does not clear the remaining assets or downloadable models. A release must not be marked license-audited until an SBOM/license report for its exact commit and a provenance review for included assets and models have been reviewed and retained.

## Repository-only media and model inventory (2026-12-11)

This inventory covers tracked source-tree assets. It records distribution paths and missing provenance; it is not a rights determination.

| Category | Tracked/configured items | Open evidence gap |
|---|---|---|
| Teacher avatars and UI art | 4 teacher WEBP avatars, 4 PNG app icons, 3 SVG logos/illustrations, and 37 embedded WEBP data-URI payloads in avatar source files | No item-level creator/source, permission, modification, or attribution records are recorded for the assets. |
| Audio and video | 4 MP3 clips and 3 MP4 videos; public assets are copied into web output | No file-level source/license record is present for these recordings or video soundtracks. |
| Fonts | Nunito and Russo One are loaded from Google Fonts; no font files are tracked | The font attribution/license notice and release-specific fetch configuration are not recorded here. |
| WebLLM models | `Qwen2.5-0.5B-Instruct-q4f16_1-MLC`, `SmolLM2-360M-Instruct-q4f16_1-MLC`, and `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` are configured for on-demand download | Exact upstream revisions, checksums, model terms, and required notices are not pinned in the release inventory. |
| Piper voice models | Six configured IDs are listed above and downloaded on demand; no weights are tracked | Exact fetched revisions/checksums and retained model-card evidence are not recorded. The runtime itself is disabled in app builds pending legal review. |
| Native packages and WASM | Capacitor and speech plugins are in the npm lockfile; platform projects are generated in CI | The lockfile inventory does not establish the full native dependency tree or exact binaries in each APK/IPA. |

No model-weight files, standalone dataset files, or font binaries are tracked in the repository. Models and some runtime assets are fetched on first use. The dependency-license workflow covers npm production dependencies and lockfiles for web/API; it does not clear model terms, downloadable voices, native output, or first-party media.

## Historical reference audit (2026-10-10)

- `main` contains the current proprietary `LICENSE`.
- The non-main branches `feat/microphone-reliability`, `feat/pixar-teachers`, `feat/voice-mic-redesign`, and `release/v2-local-ai` were checked and had no `LICENSE`.
- The historical tag `v1.0` was checked and had no `LICENSE`.
- These refs were not rewritten. A new license on `main` does not amend old commits/tags or retroactively revoke permissions already granted under an earlier license.
