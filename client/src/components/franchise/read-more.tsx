import type { ReactNode } from "react";

type ReadMoreProps = {
  id: string;
  title: string;
  children: ReactNode;
};

/**
 * One row of the homepage FAQ. A native <details> keeps mouse, touch, Enter and
 * Space working without script; the +/− mark comes from `.nd-faq` in the theme.
 */
export function ReadMore({ id, title, children }: ReadMoreProps) {
  return (
    <details id={id}>
      <summary>
        <span>{title}</span>
      </summary>
      {children}
    </details>
  );
}
