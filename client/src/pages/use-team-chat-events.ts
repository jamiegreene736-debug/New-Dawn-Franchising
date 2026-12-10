import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { teamChatPath } from "./team-workspace-data";

export function useTeamChatEvents(userId: string) {
  const cache = useQueryClient();
  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const stream = new EventSource(teamChatPath + "/events");
    stream.addEventListener("changed", () => {
      void cache.invalidateQueries({ queryKey: ["team-workspace", userId] });
    });
    return () => stream.close();
  }, [cache, userId]);
}
