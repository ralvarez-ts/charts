# Changelog

All notable changes to this project are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `buildScatter`: pure scatter geometry (two linear scales, ticks, a flat domain opened around its value) for the SVG adapters.

## [0.1.15] - 2026-10-25

### Fixed

- `buildCandleChart` sizes a candle's body from the distance to its nearest neighbour as well as the average slot. Candles sit at their date's position, so on an uneven axis (months of different lengths, a gap-filled period axis) two neighbours could be closer than the average slot and the bodies overlapped.

## [0.1.14] - 2026-10-20

### Fixed

- `core`: Keep the area baseline in the plot; thin value ticks on horizontal bars

## [0.1.13] - 2026-10-17

### Fixed

- `bar`: Keep every category for hover when labels are thinned

## [0.1.12] - 2026-10-17

- No functional changes.

## [0.1.3] - 2026-10-17

### Added

- `bar`: Thin crowded category labels
- Extract framework-agnostic charts engine as @ralvarezdev/charts

### Changed

- Name the geometry constants instead of bare literals

### Fixed

- Bundle the ESM entry so Node/ESM consumers resolve it

[Unreleased]: https://github.com/ralvarezdev/charts/compare/v0.1.15...HEAD
[0.1.3]: https://github.com/ralvarezdev/charts/releases/tag/v0.1.3
[0.1.12]: https://github.com/ralvarezdev/charts/compare/v0.1.3...v0.1.12
[0.1.13]: https://github.com/ralvarezdev/charts/compare/v0.1.12...v0.1.13
[0.1.14]: https://github.com/ralvarezdev/charts/compare/v0.1.13...v0.1.14
[0.1.15]: https://github.com/ralvarezdev/charts/compare/v0.1.14...v0.1.15
