import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { SeedKey } from "../types/api";

export type IntentAction = "approve" | "reject" | "snooze";

export function useActiveIntent() {
  return useQuery({
    queryKey: ["intents", "active"],
    queryFn: api.activeIntent,
    // Snoozed alerts come back on the server's clock.
    refetchInterval: 30_000,
  });
}

export function useAllIntents() {
  return useQuery({
    queryKey: ["intents", "all"],
    queryFn: () => api.intents(),
    refetchInterval: 30_000,
  });
}

function useRefreshAlerts() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["intents"] });
    qc.invalidateQueries({ queryKey: ["liveSnapshot"] });
  };
}

export function useSeedAlert() {
  const refresh = useRefreshAlerts();
  return useMutation({ mutationFn: (key: SeedKey) => api.seed(key), onSettled: refresh });
}

export function useDecide() {
  const refresh = useRefreshAlerts();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: IntentAction }) => api[action](id),
    // Also after an error: another tab may already have decided this alert.
    onSettled: refresh,
  });
}
