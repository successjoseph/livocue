---
title: LiVoCue
emoji: 🎙️
colorFrom: red
colorTo: pink
sdk: gradio
sdk_version: 6.33.0
python_version: '3.12'
app_file: app.py
pinned: false
---

# LivoCue speech engine

The cloud speech-to-text engine for LivoCue's build. A short audio clip goes in, text comes out.
The LivoCue site never calls this Space directly: its `/api/transcribe` function does, so the Hugging Face token stays on the server.

This folder is synced to the Space by `.github/workflows/sync-space.yml` whenever it changes on `main`.
Edit the files here, not on the Space.
