import type { ReactNode } from "react";

// AdminWorkspace supplies authentication and navigation for every /crm route.
export function CrmLayout({ children }: { children: ReactNode }) {
  return <div className="min-w-0">{children}</div>;
}
