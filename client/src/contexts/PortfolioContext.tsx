import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { bundledPortfolio, fetchPortfolioData } from "@/services/portfolioApi";

const PortfolioContext = createContext(bundledPortfolio);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [portfolio, setPortfolio] = useState(bundledPortfolio);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    fetchPortfolioData(controller.signal).then(data => {
      clearTimeout(timeout);
      if (!controller.signal.aborted) setPortfolio(data);
    });
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  return <PortfolioContext.Provider value={portfolio}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() {
  return { portfolio: useContext(PortfolioContext) };
}
