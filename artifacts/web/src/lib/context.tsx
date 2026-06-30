import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useListCompanies, getListCompaniesQueryKey } from "@workspace/api-client-react";

type AppContextType = {
  companyId: number | null;
  setCompanyId: (id: number) => void;
};

const AppContext = createContext<AppContextType>({ companyId: null, setCompanyId: () => {} });

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [companyId, setCompanyId] = useState<number | null>(() => {
    const stored = localStorage.getItem("talentflow_companyId");
    return stored ? parseInt(stored, 10) : null;
  });

  const { data: companies } = useListCompanies({
    query: { enabled: isAuthenticated, queryKey: getListCompaniesQueryKey() }
  });

  useEffect(() => {
    if (companies && companies.length > 0) {
      if (!companyId || !companies.find(c => c.id === companyId)) {
        setCompanyId(companies[0].id);
      }
    }
  }, [companies, companyId]);

  useEffect(() => {
    if (companyId) {
      localStorage.setItem("talentflow_companyId", companyId.toString());
    }
  }, [companyId]);

  return (
    <AppContext.Provider value={{ companyId, setCompanyId }}>
      {children}
    </AppContext.Provider>
  );
}

export const useAppContext = () => useContext(AppContext);
