import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useListCompanies, getListCompaniesQueryKey } from "@workspace/api-client-react";

type AppContextType = {
  companyId: number | null;
  setCompanyId: (id: number) => void;
  companiesLoaded: boolean;
  hasCompanies: boolean;
};

const AppContext = createContext<AppContextType>({
  companyId: null,
  setCompanyId: () => {},
  companiesLoaded: false,
  hasCompanies: false,
});

const JOIN_DEMO_KEY = "talentflow_join_demo";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [companyId, setCompanyId] = useState<number | null>(() => {
    const stored = localStorage.getItem("talentflow_companyId");
    return stored ? parseInt(stored, 10) : null;
  });

  const { data: companies, isSuccess } = useListCompanies({
    query: { enabled: isAuthenticated, queryKey: getListCompaniesQueryKey() }
  });

  useEffect(() => {
    if (!companies || companies.length === 0) return;

    const demo = companies.find(c => c.isDemo);
    const ownCompanies = companies.filter(c => !c.isDemo);

    // Visitors who arrived via the landing-page "explore the demo" entry point
    // land directly inside the shared demo, overriding any prior selection.
    if (localStorage.getItem(JOIN_DEMO_KEY)) {
      localStorage.removeItem(JOIN_DEMO_KEY);
      if (demo) {
        setCompanyId(demo.id);
        return;
      }
    }

    // Keep the current selection if it still points to an accessible workspace.
    if (companyId && companies.find(c => c.id === companyId)) return;

    // Otherwise prefer one of the user's own workspaces, falling back to the
    // shared demo so nobody is dropped onto the create-workspace screen.
    const fallback = ownCompanies[0] ?? demo ?? companies[0];
    setCompanyId(fallback.id);
  }, [companies, companyId]);

  useEffect(() => {
    if (companyId) {
      localStorage.setItem("talentflow_companyId", companyId.toString());
    }
  }, [companyId]);

  return (
    <AppContext.Provider
      value={{
        companyId,
        setCompanyId,
        companiesLoaded: isSuccess,
        hasCompanies: !!companies && companies.length > 0,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useAppContext = () => useContext(AppContext);
