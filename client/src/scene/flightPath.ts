// The disk and every element use the same viewport coordinates and clock.
export interface Flight {
  width: number;
  height: number;
  top: number;
  direction: number;
  start: number;
  duration: number;
}

export function position(t: number, { width, height, top, direction }: Flight) {
  return { x: width * (.5 + direction * 1.44 * (t - .5)), y: top + height / 2 };
}

function scale({ width, height }: Flight) {
  return width < height ? .88 : .76;
}

// The canvas width is 2.1 times the short side and the shader spans
// 11.6 shadow radii horizontally. Use that same unit for tidal distortion.
export function shadowRadius(flight: Flight) {
  return Math.min(flight.width, flight.height) * 2.1 * scale(flight) / 11.6;
}

export function sweep(disk: HTMLElement, flight: Flight) {
  const { start, duration } = flight;
  const frames = [0, .12, .88, 1].map(t => {
    const { x, y } = position(t, flight);
    return {
      offset: t,
      opacity: t === 0 || t === 1 ? 0 : 1,
      transform: `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale(flight)})`,
    };
  });
  disk.hidden = false;
  const motion = disk.animate(frames, { duration, fill: "both" });
  motion.startTime = start;
  return () => {
    motion.cancel();
    disk.hidden = true;
  };
}
