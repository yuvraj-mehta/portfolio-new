import fragment from "./wormhole.frag?raw";
import { fullscreen } from "./fullscreen";

export function createGas(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const renderer = fullscreen(canvas, fragment);
  if (!renderer) return;
  const { gl, program } = renderer;
  const time = gl.getUniformLocation(program, "seconds");
  const center = gl.getUniformLocation(program, "center");
  let frame = 0;
  function draw(seconds: number, x = 0) {
    gl.uniform1f(center, x);
    gl.uniform1f(time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Compile, allocate and submit a real draw before the first navigation.
  // The canvas travels with the disk, so no full-viewport buffer is needed.
  gl.viewport(0, 0, canvas.width, canvas.height);
  draw(0);

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  return {
    play(start: number, duration: number, distance = 0) {
      stop();
      function tick(now: number) {
        if (now >= start + duration) return;
        const dt = Math.max(0, now - start);
        draw(dt * .001, distance * (dt / duration - .5));
        frame = requestAnimationFrame(tick);
      }
      tick(performance.now());
      return stop;
    },
    dispose() {
      stop();
      gl.useProgram(null);
      gl.deleteProgram(program);
      canvas.width = canvas.height = 0;
    },
  };
}
