import { motion } from "@/scene/motion";
import { useEffect, useRef } from "react";
import { whenCameraReady } from "@/scene/view";
import { renderPlanet, type Scene } from "@/scene/renderPlanet";

import SolarSystem from "./SolarSystem";
import { useLocation } from "react-router-dom";

function World({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    let release: (() => void) | undefined;
    let cancel: (() => void) | undefined;
    function start() {
      cancel = whenCameraReady(() => { release = renderPlanet(host, scene); });
    }
    function update() {
      cancel?.();
      release?.();
      if (!motion.matches) {
        // On touch screens the camera is stationary until the first scroll.
        // Let the shader's baked pose paint first, then warm up in idle time.
        if (matchMedia("(pointer: coarse)").matches && window.requestIdleCallback) {
          const idle = window.requestIdleCallback(start, { timeout: 800 });
          cancel = () => window.cancelIdleCallback(idle);
        } else start();
      }
    }
    update();
    motion.addEventListener("change", update);
    return () => {
      cancel?.();
      release?.();
      motion.removeEventListener("change", update);
    };
  }, [scene]);
  return (
    <div ref={ref} className="planet" data-scene={scene} aria-hidden
      style={{ "--still": `url(/art/${scene}.webp)` } as React.CSSProperties} />
  );
}

export function Panorama({ scene }: { scene: Exclude<Scene, "planet"> }) {
  const { pathname } = useLocation();
  const angle = ({"/skills": -16, "/coding": 12, "/contact": -24, "/experience": 26, "/education": -8} as Record<string,number>)[pathname] ?? 6;
  return <div className="panorama" aria-hidden>
    <svg viewBox="0 0 460 160" fill="none" className="trajectory">
      <g transform={`rotate(${angle} 230 80)`} stroke="currentColor">
        <ellipse cx="230" cy="80" rx="203" ry="42" strokeDasharray="2 6" opacity=".52"/>
        <circle cx="68" cy="55" r="3" fill="currentColor" />
        <circle cx="392" cy="105" r="2" fill="currentColor"/>
        {pathname === "/contact" && [9,17,25].map(r=><circle key={r} cx="68" cy="55" r={r} opacity={5/r}/>)}
      </g>
    </svg>
    <World scene={scene} />
  </div>;
}

export default function Planet() {
  return (
    <div className="planet-scene">
      <svg aria-hidden className="orbits" viewBox="0 0 900 600" fill="none">
        <g transform="rotate(-24 450 300)" stroke="currentColor">
          <ellipse cx="450" cy="300" rx="537" ry="130" strokeOpacity=".22" />
          <ellipse cx="450" cy="300" rx="562" ry="143" strokeOpacity=".32" strokeDasharray="2 7" />
          <circle cx="181.5" cy="187.4" r="3" fill="currentColor" />
          <circle cx="718.5" cy="412.6" r="3" fill="currentColor" />
        </g>
      </svg>
      <World scene="planet" />
      <SolarSystem />
    </div>
  );
}
