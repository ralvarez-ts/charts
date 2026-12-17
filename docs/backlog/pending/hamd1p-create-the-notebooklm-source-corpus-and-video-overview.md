---
title: Create the NotebookLM source corpus and video overview
priority: p3
section: charts
topics:
    - docs
    - video
    - notebooklm
---
Build a grounded source corpus for Gemini Notebook (NotebookLM) with `notebook-source-writer`, then generate the video overview.

Planned corpus under `docs/learning/charts/`:
- `00-overview.md`: the framework-agnostic chart engine and the ideas worth a video.
- `01-chart-math.md`: the chart math extracted from the finance app and reused by other apps.
- `PROMPTS.md`: upload order, video/audio prompts, study questions and verification checks.

Video ideas:
- "A framework-agnostic chart engine extracted from a finance app"

Acceptance: `scripts/check_corpus.py docs/learning/charts --repo .` passes, `PROMPTS.md` has video and audio prompts, and the generated video overview is reviewed for citations, grounded numbers and code references.