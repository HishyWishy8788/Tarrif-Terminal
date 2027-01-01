import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useProfile() {
  return useQuery({ queryKey: ["profile"], queryFn: api.profile });
}

export function useSaveProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.saveProfile,
    onSuccess: (profile) => {
      qc.setQueryData(["profile"], profile);
      // The server recalculates open alerts from the new profile.
      qc.invalidateQueries({ queryKey: ["intents"] });
      qc.invalidateQueries({ queryKey: ["liveSnapshot"] });
    },
  });
}
