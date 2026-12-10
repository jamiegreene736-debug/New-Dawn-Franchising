import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { TeamChatPage, TeamChatWorkspace } from "@shared/team-chat";

export const teamWorkspaceKey = (userId: string) => ["team-workspace", userId, "overview"] as const;
export const roomMessagesKey = (userId: string, roomId: string) => ["team-workspace", userId, "messages", roomId] as const;
export const teamChatPath = "/api/crm/chat";

export async function chatRequest<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(teamChatPath + path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error(detail?.error || detail?.message || "Team messaging is unavailable. Please try again.");
  }
  return response.json();
}

export function useTeamWorkspace(userId: string, enabled = true) {
  return useQuery({
    queryKey: teamWorkspaceKey(userId),
    queryFn: ({ signal }) => chatRequest<TeamChatWorkspace>("", undefined, signal),
    enabled,
    staleTime: 2500,
    refetchInterval: 6000,
    refetchOnWindowFocus: true,
  });
}

export function useRoomMessages(userId: string, roomId: string, parentId?: number) {
  return useInfiniteQuery({
    queryKey: [...roomMessagesKey(userId, roomId), parentId ?? "timeline"],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams();
      if (pageParam != null) params.set("before", String(pageParam));
      if (parentId !== undefined) params.set("parentId", String(parentId));
      return chatRequest<TeamChatPage>(`/rooms/${encodeURIComponent(roomId)}/messages?${params}`, undefined, signal);
    },
    initialPageParam: null as number | null,
    getNextPageParam: page => page.hasMore ? page.messages[0]?.id : undefined,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    staleTime: 1500,
  });
}
