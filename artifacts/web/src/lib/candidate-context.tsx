import React, { createContext, useContext } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCandidateAccount,
  getGetCandidateAccountQueryKey,
  type CandidateAccount,
} from "@workspace/api-client-react";

type CandidateAuthContextType = {
  account: CandidateAccount | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refresh: () => Promise<void>;
};

const CandidateAuthContext = createContext<CandidateAuthContextType>({
  account: null,
  isLoading: true,
  isAuthenticated: false,
  refresh: async () => {},
});

export function CandidateAuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useGetCandidateAccount({
    query: {
      queryKey: getGetCandidateAccountQueryKey(),
      retry: false,
      staleTime: 30_000,
    },
  });

  const account = !isError && data?.account ? data.account : null;

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: getGetCandidateAccountQueryKey() });
  };

  return (
    <CandidateAuthContext.Provider
      value={{
        account,
        isLoading,
        isAuthenticated: !!account,
        refresh,
      }}
    >
      {children}
    </CandidateAuthContext.Provider>
  );
}

export const useCandidateAuth = () => useContext(CandidateAuthContext);
