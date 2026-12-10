export const reactionOptions = ["👍", "❤️", "🎉", "👀", "✅", "🙏"] as const;
export type Reaction = (typeof reactionOptions)[number];
export const maxTeamFileBytes = 2 * 1024 * 1024;
export interface ChatFile { name:string; size:number }
export interface ChatReaction { emoji:Reaction; count:number; mine:boolean }
