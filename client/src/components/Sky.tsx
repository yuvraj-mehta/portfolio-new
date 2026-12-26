import { useEffect, useRef } from "react";
import { observeView } from "@/scene/view";

// Paint the two depth planes once per resize. Camera movement only composites them.
function paint(canvas: HTMLCanvasElement, near: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const scale = Math.min(2, devicePixelRatio, Math.sqrt(5600000 / (width * height)));
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  let seed = near ? 239 : 12345;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const count = Math.min(4200, width * height / (near ? 11500 : 630));
  for (let i = 0; i < count; i++) {
    const x = random()*width, y = random()*height;
    const size = random() ** 5;
    ctx.fillStyle = i%4 ? "#fff" : "#fff0d7";
    ctx.globalAlpha = (.18 + .72 * random()) * (near ? .94 : .62);
    ctx.beginPath();
    ctx.arc(x, y, near ? .7 + size * .86 : .32 + size * .52, 0, Math.PI * 2);
    ctx.fill();
    if (near && size > .84) {
      const halo = ctx.createRadialGradient(x,y,0,x,y,14);
      halo.addColorStop(0,"#fff4dc99");
      halo.addColorStop(.37,"#fff4dc26");
      halo.addColorStop(1,"#ffe4c100");
      ctx.fillStyle = halo;
      ctx.fillRect(x-14,y-14,28,28);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x-.45,y-6,.9,12);
      ctx.fillRect(x-4,y-.45,8,.9);
    }
  }
  if (near) return;
  // An inclined band of fine dust, loosely following the rings on Home.
  const grains = Math.min(14500, width * height / 65);
  for (let i = 0; i < grains; i++) {
    const t = random() - .5;
    const spread = random() + random() + random() - 1.5;
    const x = width * (.68 + t * .95);
    const y = height * .38 - width * .4 * t + spread * 156 + 18 * Math.sin(t * 19);
    ctx.globalAlpha = (.06 + .43 * random()) * (1 - 4 * t * t);
    ctx.fillStyle = i % 4 ? "#fff" : "#f9deb0";
    const side = .38 + .78 * random() ** 3;
    ctx.fillRect(x, y, side, side);
  }
}

export default function Sky() {
  const sky = useRef<HTMLDivElement>(null);
  const terrain = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [far, near] = sky.current!.querySelectorAll("canvas");
    const observer = new ResizeObserver(() => {
      paint(far, false);
      paint(near, true);
    });
    observer.observe(sky.current!);
    const unsubscribe = observeView((x,y,scroll) => {
      if (terrain.current) terrain.current.style.transform = `translate3d(${-24*x}px,${14*y+18-32*scroll}px,0)`;
      far.style.transform = `translate3d(${-4*x}px,${3*y-8*scroll}px,0)`;
      near.style.transform = `translate3d(${-19*x}px,${14*y-32*scroll}px,0)`;
    });
    return () => { observer.disconnect(); unsubscribe(); };
  }, []);
  return <div className="sky" ref={sky} aria-hidden><canvas /><canvas /><div className="terrain" ref={terrain} /></div>;
}
