import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { teamChatPath } from "./team-workspace-data";

export function useTeamChatEvents(userId: string) {
  const cache = useQueryClient();
  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const stream = new EventSource(teamChatPath + "/events");
    const refresh = () => {
      void cache.invalidateQueries({ queryKey: ["team-workspace", userId] });
      void cache.invalidateQueries({ queryKey: ["lead-intake"], type: "active" });
    };
    stream.addEventListener("ready", refresh);
    stream.addEventListener("changed", refresh);
    return () => stream.close();
  }, [cache, userId]);
}
