import AsyncStorage from "@react-native-async-storage/async-storage";
import { useListCompanies, type Company } from "@workspace/api-client-react";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "talentflow_companyId";

interface AppContextValue {
  companies: Company[];
  activeCompany: Company | null;
  activeCompanyId: number | null;
  setActiveCompanyId: (id: number) => void;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

const AppContext = createContext<AppContextValue>({
  companies: [],
  activeCompany: null,
  activeCompanyId: null,
  setActiveCompanyId: () => {},
  isLoading: true,
  isError: false,
  refetch: () => {},
});

export function AppProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, isError, refetch } = useListCompanies();
  const companies = useMemo<Company[]>(() => data ?? [], [data]);

  const [activeCompanyId, setActiveCompanyIdState] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = Number(stored);
        if (!Number.isNaN(parsed)) setActiveCompanyIdState(parsed);
      }
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated || companies.length === 0) return;
    const valid = activeCompanyId != null && companies.some((c) => c.id === activeCompanyId);
    if (!valid) {
      const first = companies[0]!.id;
      setActiveCompanyIdState(first);
      AsyncStorage.setItem(STORAGE_KEY, String(first));
    }
  }, [hydrated, companies, activeCompanyId]);

  const setActiveCompanyId = useCallback((id: number) => {
    setActiveCompanyIdState(id);
    AsyncStorage.setItem(STORAGE_KEY, String(id));
  }, []);

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) ?? null,
    [companies, activeCompanyId],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      companies,
      activeCompany,
      activeCompanyId,
      setActiveCompanyId,
      isLoading: isLoading || !hydrated,
      isError,
      refetch,
    }),
    [companies, activeCompany, activeCompanyId, setActiveCompanyId, isLoading, hydrated, isError, refetch],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  return useContext(AppContext);
}
