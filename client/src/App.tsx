import { lazy, memo, Suspense, useLayoutEffect, useState, type ComponentType } from "react";
import { matchPath, BrowserRouter, Navigate, Route, Routes, type Location } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { PortfolioProvider } from "@/contexts/PortfolioContext";
import { flightStyles } from "@/scene/tidalPull";
import usePageFlight from "./components/usePageFlight";
import Navigation from "./components/Navigation";
import Sky from "./components/Sky";
import Footer from "./components/Footer";
import "./styles/space.css";
import { metadata } from "./data/metadata";
import Overview from "./pages/Overview";
import NotFound from "./pages/NotFound";

const loaders = {
  "projects/:slug": () => import("./pages/CaseStudy"),
  recruiter: () => import("./pages/Recruiter"),
  about: () => import("./pages/About"),
  experience: () => import("./pages/Experience"),
  education: () => import("./pages/Education"),
  skills: () => import("./pages/Skills"),
  coding: () => import("./pages/Coding"),
  projects: () => import("./pages/Projects"),
  contact: () => import("./pages/Contact"),
  chat: () => import("./pages/Chat"),
};
const pages = Object.entries(loaders).map(([path, load]) => {
  let loaded: ComponentType | undefined;
  let pending: Promise<void> | undefined;
  const Lazy = lazy(load);
  function Page() {
    // A preloaded route can mount in one commit, without first rendering
    // Suspense's loading state. Keep its identity stable through landing.
    const [View] = useState(() => loaded ?? Lazy);
    return <View />;
  }
  return {
    path, Page,
    preload() {
      if (loaded) return;
      pending ??= load().then(module => { loaded = module.default; })
        .finally(() => { pending = undefined; });
      return pending;
    },
  };
});
function preload(pathname: string) {
  return pages.find(page => matchPath("/" + page.path, pathname))?.preload();
}

function RouteEffects({ pathname, hash, ready }: { pathname: string; hash: string; ready: () => void }) {
  useLayoutEffect(() => {
    const meta = metadata(pathname, import.meta.env.VITE_SITE_URL ? new URL(import.meta.env.VITE_SITE_URL).origin : "https://yuvraj-mehta.vercel.app");
    document.title = meta.title;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", meta.url);
    for (const [key,value] of Object.entries(meta.fields)) {
      document.querySelector(`meta[name="${key}"],meta[property="${key}"]`)?.setAttribute("content",value);
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema) schema.textContent = meta.schema;
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("main")?.focus({ preventScroll: true });
    }
    ready();
  }, [pathname, hash, ready]);

  return null;
}

// The page stays mounted while its wrapper switches from current to
// departing. Reuse the route tree throughout that switch and landing.
const PageRoutes = memo(function PageRoutes({ shown }: { shown: Location }) {
  return (
    <Routes location={shown}>
      <Route path="/" element={<Overview />} />
      <Route path="/projects/gatherly" element={<Navigate replace to="/projects/syncspace" />} />
      <Route path="/overview" element={<Navigate replace to={"/" + shown.hash} />} />
      {pages.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
});

// Change hit testing in the same commit as the fixed position and aria-hidden.
// Doing this in the preceding animation frame restyles the old page twice.
function markDeparting(page: HTMLDivElement | null) {
  if (page) page.inert = true;
}

function PageLayers() {
  const { scene, overlay, content, ready } = usePageFlight(preload);
  const layers = scene.departing ? [scene.departing.location, scene.current] : [scene.current];
  return (
    <>
      {layers.map(shown => {
        const leaving = shown === scene.departing?.location;
        return (
          <div key={shown.pathname} className="page-content" ref={leaving ? markDeparting : content}
            aria-hidden={leaving || undefined}
            style={leaving ? { top: scene.departing?.top } : undefined}>
            <main id={leaving ? undefined : "main"} tabIndex={-1}>
              <Suspense fallback={<p className="wrap page route-loading" role="status">Loading…</p>}>
                <PageRoutes shown={shown} />
                {!leaving && <RouteEffects pathname={shown.pathname} hash={shown.hash} ready={ready} />}
              </Suspense>
            </main>
            <Footer />
          </div>
        );
      })}
      <div ref={overlay} className="wormhole" aria-hidden hidden />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <PortfolioProvider>
        <ThemeProvider>
          <a className="skip" href="#main">Skip to content</a>
          <style>{flightStyles}</style>
          <Sky />
          <Navigation />
          <PageLayers />
        </ThemeProvider>
      </PortfolioProvider>
    </BrowserRouter>
  );
}
