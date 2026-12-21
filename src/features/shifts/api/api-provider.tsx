"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { ApiClient } from "./client";
import { createMockApi, type Scenario } from "./mock/mock-client";

type ApiContextValue = {
  client: ApiClient;
  scenario: Scenario;
  setScenario: (scenario: Scenario) => void;
};

const ApiContext = createContext<ApiContextValue | null>(null);

/**
 * Supplies the API client. In this step it's the in-memory mock; step 2 swaps
 * `createMockApi().client` for an HTTP client with the same interface.
 */
export function ApiProvider({ children, initialScenario = "live" }: { children: ReactNode; initialScenario?: Scenario }) {
  const queryClient = useQueryClient();
  const [scenario, setScenarioState] = useState<Scenario>(initialScenario);
  const [mock] = useState(() => createMockApi({ scenario: initialScenario }));

  const setScenario = useCallback(
    (next: Scenario) => {
      mock.setScenario(next);
      setScenarioState(next);
      void queryClient.resetQueries();
    },
    [queryClient, mock],
  );

  return <ApiContext.Provider value={{ client: mock.client, scenario, setScenario }}>{children}</ApiContext.Provider>;
}

function useApiContext(): ApiContextValue {
  const value = useContext(ApiContext);
  if (!value) throw new Error("useApi needs an ApiProvider");
  return value;
}

/** The one way the UI reaches data. Shaped exactly like the API. */
export function useApi(): ApiClient {
  return useApiContext().client;
}

/** For the UI state switcher only. */
export function useMockScenario(): [Scenario, (scenario: Scenario) => void] {
  const { scenario, setScenario } = useApiContext();
  return [scenario, setScenario];
}
