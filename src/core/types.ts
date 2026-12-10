// Framework-free geometry types. Nothing here (or in core/*) touches the DOM
// or React, so the same core can drive an SVG adapter, a Canvas adapter, or a
// native one (Cairo/librsvg) later — see the E5 spike notes.

export interface Size {
  width: number;
  height: number;
}

export interface Tick {
  pos: number;
  label: string;
}
