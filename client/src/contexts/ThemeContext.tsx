import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";

const themes = [
  { id: "dusk", name: "Dusk", description: "Starlight on black" },
  { id: "daylight", name: "Daylight", description: "Purple on soft white" },
  { id: "midnight", name: "Midnight", description: "Silver on black" },
  { id: "cosmic", name: "Cosmic", description: "Sky blue on midnight blue" },
  { id: "cosmic-white", name: "Cosmic White", description: "Moonlight gold on black" },
  { id: "ocean-depth", name: "Ocean Depth", description: "Sky blue on deep teal" },
  { id: "cyberpunk", name: "Cyberpunk", description: "Mint on blue-black" },
] as const;

type Theme = typeof themes[number]["id"];
const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void } | null>(null);

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem("portfolio-theme");
    return themes.find(t => t.id === saved)?.id ?? "dusk";
  } catch {
    return "dusk";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(initialTheme);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch {
      // Storage may be disabled. Theme changes still work for this session.
    }
  }, [theme]);
  return <ThemeContext.Provider value={{theme, setTheme}}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("Missing ThemeProvider");
  return { ...value, themes };
}
