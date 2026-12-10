import { createContext, type MutableRefObject } from "react";

export type MailCommand = {
  label: string;
  shortcut?: string;
  execute: () => void;
};
export const MailCommandsContext = createContext<MutableRefObject<
  MailCommand[]
> | null>(null);
