import { motion } from "@/scene/motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, type Location } from "react-router-dom";
import { holdCamera } from "@/scene/view";
import { prepareDisk } from "@/scene/disk";
import { prepareDeparture, tidalPull } from "@/scene/tidalPull";
import { sweep, type Flight } from "@/scene/flightPath";



function measure(page: HTMLElement, direction: number): Flight {
  const compact = innerWidth < 760 || matchMedia("(pointer: coarse)").matches;
  const top = page.getBoundingClientRect().top + scrollY;
  return {
    width: page.clientWidth, height: innerHeight - top, top, direction,
    start: performance.now(), duration: motion.fast ? 680 : compact ? 1120 : 1240,
  };
}

interface Scene {
  current: Location;
  departing?: { location: Location; top: number };
}

export default function usePageFlight(preload: (path: string) => Promise<void> | undefined) {
  const requested = useLocation();
  const [location, setLocation] = useState(requested);
  const [scene, setScene] = useState<Scene>({ current: location });
  const displayed = useRef(location);
  const index = useRef(history.state?.idx ?? 0);
  const content = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const diskRenderer = useRef<ReturnType<typeof prepareDisk>>();
  const active = useRef<(handoff?: boolean) => (() => void) | undefined>();
  const onArrival = useRef<() => void>();
  const ready = useCallback(() => onArrival.current?.(), []);

  useEffect(() => {
    const disk = overlay.current!;
    function prepare() {
      diskRenderer.current?.dispose();
      diskRenderer.current = motion.matches ? undefined : prepareDisk(disk);
    }
    prepare();
    motion.addEventListener("change", prepare);
    function anticipate(event: PointerEvent) {
      if (motion.matches || event.button !== 0) return;
      const link = event.target instanceof Element && event.target.closest("a");
      if (!link || link.target || link.hasAttribute("download") ||
          link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
      void preload(link.pathname)?.catch(() => { /* Navigation can retry. */ });
    }
    window.addEventListener("pointerdown", anticipate, { capture: true, passive: true });
    return () => {
      diskRenderer.current?.dispose();
      diskRenderer.current = undefined;
      motion.removeEventListener("change", prepare);
      window.removeEventListener("pointerdown", anticipate, true);
    };
  }, [preload]);

  // Keep the current view live while the next route's code and CSS load.
  // A slow import must never spend the destination's animation time.
  useLayoutEffect(() => {
    if (requested === location) return;
    if (active.current && location.pathname === requested.pathname &&
        location.search === requested.search && location.hash === requested.hash) return;
    const pending = requested.pathname !== displayed.current.pathname && !motion.matches && !document.hidden
      ? preload(requested.pathname) : undefined;
    if (!pending) {
      setLocation(requested);
      return;
    }
    let current = true;
    const page = content.current;
    page?.setAttribute("aria-busy", "true");
    function proceed() {
      if (!current) return;
      page?.removeAttribute("aria-busy");
      setLocation(requested);
    }
    // On failure let the normal lazy route retry instead of blocking navigation.
    void pending.then(proceed, proceed);
    return () => {
      current = false;
      page?.removeAttribute("aria-busy");
    };
  }, [requested, location, preload]);

  useLayoutEffect(() => {
    displayed.current = scene.current;
  }, [scene]);

  useLayoutEffect(() => () => { active.current?.(); }, []);

  useEffect(() => {
    if (scene.departing || motion.matches || !window.requestIdleCallback) return;
    let release: (() => void) | undefined;
    const idle = requestIdleCallback(deadline => {
      const page = content.current;
      if (!page || motion.matches || document.hidden || !overlay.current?.hidden ||
          deadline.timeRemaining() < 7) return;
      release = prepareDeparture(page, measure(page, 1));
    });
    return () => {
      cancelIdleCallback(idle);
      release?.();
    };
  }, [scene]);

  useLayoutEffect(() => {
    const next = history.state?.idx ?? 0;
    const direction = next < index.current ? -1 : 1;
    index.current = next;
    const from = displayed.current;
    const disk = overlay.current;
    const source = content.current;
    if (!disk || !source || motion.matches || document.hidden ||
        from.pathname === location.pathname || from.pathname === "/overview" || location.pathname === "/overview") {
      active.current?.();
      setScene({ current: location });
      return;
    }

    // On a second navigation keep the first reveal underneath a short fade.
    // Cancelling its transforms here would flash the entire intermediate page.
    const interrupted = active.current?.(true);
    const flight = measure(source, direction);
    const sourceTop = flight.top - scrollY;
    const events = new AbortController();
    const resume = holdCamera();
    const stopSource = interrupted ?? tidalPull(source, flight);
    const stopDisk = sweep(disk, flight);
    const stopGas = diskRenderer.current?.play(flight);
    let stopDestination: (() => void) | undefined;

    // Commit during the idle slot itself. Queuing a second React task can
    // push layout into the next frame alongside the incoming animations.
    let idle: number | undefined;
    // Give image-heavy routes a complete idle slot before the first release.
    const gallery = location.pathname === "/" || location.pathname === "/projects";
    const deadline = flight.start + (gallery ? flight.duration * .135 : 100);
    function scheduleMount(budget?: IdleDeadline) {
      const remaining = deadline - performance.now();
      if (window.requestIdleCallback && remaining > 0 && (!budget || budget.timeRemaining() < (gallery ? 12 : 9))) {
        idle = requestIdleCallback(scheduleMount, { timeout: Math.ceil(remaining) });
        return;
      }
      flushSync(() => {
        setScene({ current: location, departing: { location: from, top: sourceTop } });
      });
    }
    const stage = requestAnimationFrame(() => scheduleMount());
    let prepareArrival = 0;
    let landing: number | undefined;
    onArrival.current = () => {
      const destination = document.getElementById("main")?.parentElement;
      if (!destination || destination === source || stopDestination) return;
      // Mounting can run between frames, so one callback alone may still
      // share a paint with layout and carousel initialization.
      cancelAnimationFrame(prepareArrival);
      prepareArrival = requestAnimationFrame(() => {
        prepareArrival = requestAnimationFrame(animateArrival);
      });
      const animateArrival = () => {
        // A blocked main thread can miss the first release even with a warm
        // route. Start no later than the start of the surface fade, leaving
        // the disk's independent motion and normal landing time unchanged.
        const start = Math.max(flight.start, performance.now() - .3 * flight.duration);
        stopDestination = tidalPull(destination, { ...flight, start }, true);
        landing = window.setTimeout(finish, Math.max(0, start + flight.duration - performance.now()));
      };
    };

    function stop(handoff = false) {
      if (events.signal.aborted) return;
      active.current = undefined;
      events.abort();
      cancelAnimationFrame(prepareArrival);
      cancelAnimationFrame(stage);
      if (idle !== undefined) cancelIdleCallback(idle);
      clearTimeout(landing);
      onArrival.current = undefined;
      const destination = content.current;
      const incoming = stopDestination;
      let release: (() => void) | undefined;
      if (handoff && destination === source) {
        // Superseded again before mounting. Keep the existing exit in place.
        release = stopSource;
      } else if (handoff && destination) {
        const fade = destination.animate([{ opacity: getComputedStyle(destination).opacity }, { opacity: 0 }],
          { duration: flight.duration * .25, fill: "both", easing: "ease-out" });
        release = () => {
          fade.cancel();
          incoming?.();
        };
      } else {
        incoming?.();
      }
      source.inert = false;
      if (release !== stopSource) stopSource();
      stopGas?.();
      stopDisk();
      resume();
      return release;
    }
    function finish() {
      stop();
      setScene({ current: location });
    }

    const options = { signal: events.signal, passive: true };
    // The header stays live. A second navigation starts its own flight,
    // and incidental trackpad motion or mobile browser chrome won't skip it.
    window.addEventListener("keydown", event => {
      if (event.key === "Escape" || event.key === "Tab") finish();
    }, options);
    window.addEventListener("pointerdown", event => {
      if (event.target instanceof Element && event.target.closest("#main :is(a,button,input,textarea,select,summary)")) finish();
    }, options);
    const initialWidth = innerWidth;
    window.addEventListener("resize", () => {
      if (innerWidth !== initialWidth) finish();
    }, options);
    document.addEventListener("visibilitychange", finish, options);
    motion.addEventListener("change", finish, options);
    active.current = stop;
  }, [location]);

  return { scene, overlay, content, ready };
}
