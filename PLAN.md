# Plan: 0.55.22 — invisible page text
Goal: guest page text is readable whatever is behind the WebView.

1. [x] src/core.ts PAGE_CSS: html background = --host-bg.
2. [~] Retest: text visible, Theme follows Control Center.

Open: why the native background stayed black in light mode (not reproduced off-device).
