---
title: LivoCue speech engine
emoji: 🎙️
colorFrom: orange
colorTo: pink
sdk: gradio
app_file: app.py
pinned: false
---

# LivoCue speech engine

The cloud speech-to-text engine for LivoCue's build. A short audio clip goes in, text comes out.
The LivoCue site never calls this Space directly: its `/api/transcribe` function does, so the Hugging Face token stays on the server.

This folder is synced to the Space by `.github/workflows/sync-space.yml` whenever it changes on `main`.
Edit the files here, not on the Space.
