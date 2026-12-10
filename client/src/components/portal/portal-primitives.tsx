import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type PortalTone =
  | "grey"
  | "blue"
  | "green"
  | "amber"
  | "orange"
  | "red"
  | "purple"
  | "teal";

const TONE_CLASS: Record<PortalTone, string> = {
  grey: "p-tone-grey",
  blue: "p-tone-blue",
  green: "p-tone-green",
  amber: "p-tone-amber",
  orange: "p-tone-orange",
  red: "p-tone-red",
  purple: "p-tone-purple",
  teal: "p-tone-teal",
};

/** Exude v7 / Attio semantic data chip: subtle family tint, 1px inset ring, optional dot or icon. */
export function PortalChip({
  tone = "grey",
  dot = false,
  icon: Icon,
  size = "sm",
  className,
  children,
}: {
  tone?: PortalTone;
  dot?: boolean;
  icon?: LucideIcon;
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        TONE_CLASS[tone],
        "p-chip inline-flex shrink-0 items-center whitespace-nowrap font-medium transition-colors",
        size === "sm"
          ? "h-[22px] gap-1.5 rounded-md px-2 text-[12px] leading-none"
          : "h-6 gap-1.5 rounded-md px-2.5 text-[12.5px] leading-none",
        className,
      )}
    >
      {dot && <span aria-hidden className="p-chip-dot size-1.5 shrink-0 rounded-full" />}
      {Icon && <Icon aria-hidden className="size-3 shrink-0" strokeWidth={1.8} />}
      {children}
    </span>
  );
}

/** Extraordinary-style compact neutral pill for greeting header metadata strips. */
export function PortalMetaPill({
  dotColor,
  icon: Icon,
  label,
  value,
  className,
  children,
}: {
  dotColor?: "green" | "orange" | "blue" | "amber" | "grey" | "purple";
  icon?: LucideIcon;
  label?: string;
  value?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const dotClass =
    dotColor === "green"
      ? "bg-[#02ad6e]"
      : dotColor === "orange"
        ? "bg-[#f97316]"
        : dotColor === "blue"
          ? "bg-[#266df0]"
          : dotColor === "amber"
            ? "bg-[#f59e0b]"
            : dotColor === "purple"
              ? "bg-[#864aff]"
              : dotColor === "grey"
                ? "bg-[#898a8d]"
                : null;

  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md bg-[#f4f5f6] px-2.5 text-[12.5px] text-[#4c4e52] ring-1 ring-inset ring-black/[0.04]",
        className,
      )}
    >
      {dotClass && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dotClass)} />}
      {Icon && <Icon aria-hidden className="size-3.5 shrink-0 text-[#686a6f]" strokeWidth={1.7} />}
      {label && <span className="text-[#686a6f]">{label}</span>}
      {value !== undefined && <span className="font-medium text-[#101112]">{value}</span>}
      {children}
    </span>
  );
}

/** Crisp initials avatar matching Extraordinary / Attio aesthetic. */
export function PortalAvatar({
  name,
  size = "md",
  tone = "ink",
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "ink" | "blue" | "green" | "purple" | "subtle";
  className?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const sizeClass =
    size === "xs"
      ? "size-5 text-[10px]"
      : size === "sm"
        ? "size-7 text-[11px]"
        : size === "lg"
          ? "size-11 text-[15px]"
          : "size-9 text-[13px]";

  const toneClass =
    tone === "blue"
      ? "bg-[#edf3ff] text-[#1f56bd] ring-[#d6e5ff]"
      : tone === "green"
        ? "bg-[#e7f9f0] text-[#06764c] ring-[#c8f2dd]"
        : tone === "purple"
          ? "bg-[#f4f0ff] text-[#6035b2] ring-[#e5dafd]"
          : tone === "subtle"
            ? "bg-[#f4f5f6] text-[#4c4e52] ring-[#e6e7ea]"
            : "bg-[#101112] text-white ring-black/10";

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium ring-1 ring-inset",
        sizeClass,
        toneClass,
        className,
      )}
    >
      {initials || "ND"}
    </span>
  );
}

/** Exude v7 Panel: pure white surface, 1px hairline border, optional 44px header, optional flush body. */
export function PortalPanel({
  title,
  meta,
  actions,
  flush = false,
  className,
  bodyClassName,
  children,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const hasHeader = title !== undefined || meta !== undefined || actions !== undefined;
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-[#ebecee] bg-white",
        className,
      )}
    >
      {hasHeader && (
        <header
          className={cn(
            "flex min-h-[46px] flex-wrap items-center gap-x-2.5 gap-y-1.5 px-5 py-2.5",
            flush && "border-b border-[#ebecee]",
          )}
        >
          {title !== undefined && (
            <h2 className="text-[14px] font-semibold tracking-[-0.012em] text-[#101112]">
              {title}
            </h2>
          )}
          {meta !== undefined && (
            <span className="text-[12.5px] text-[#707277]">{meta}</span>
          )}
          {actions !== undefined && (
            <div className="ml-auto flex items-center gap-2">{actions}</div>
          )}
        </header>
      )}
      <div className={cn(!flush && (hasHeader ? "px-5 pb-5 pt-1" : "p-5"), bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

/** Extraordinary-style segmented horizontal journey progress bar with labels & dates underneath. */
export interface JourneyStep {
  id: string;
  label: string;
  sublabel?: string;
  state: "completed" | "active" | "upcoming";
}

export function PortalJourneyBar({
  title,
  rightMeta,
  steps,
  className,
}: {
  title?: string;
  rightMeta?: ReactNode;
  steps: JourneyStep[];
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      {(title || rightMeta) && (
        <div className="flex items-center justify-between gap-2">
          {title && (
            <h2 className="text-[14px] font-semibold tracking-[-0.012em] text-[#101112]">
              {title}
            </h2>
          )}
          {rightMeta && <div className="text-[12.5px] text-[#707277]">{rightMeta}</div>}
        </div>
      )}
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step) => {
          const barColor =
            step.state === "completed"
              ? "bg-[#65a30d]"
              : step.state === "active"
                ? "bg-[#f97316]"
                : "bg-[#e5e7eb]";
          return (
            <div key={step.id} className="min-w-0">
              <div className={cn("h-1.5 w-full rounded-full transition-colors", barColor)} />
              <div className="mt-2.5 min-w-0">
                <p
                  className={cn(
                    "truncate text-[13px] leading-snug",
                    step.state === "active"
                      ? "font-semibold text-[#101112]"
                      : step.state === "completed"
                        ? "font-medium text-[#3b3d41]"
                        : "font-normal text-[#898a8d]",
                  )}
                >
                  {step.label}
                </p>
                {step.sublabel && (
                  <p className="mt-0.5 truncate text-[12px] text-[#898a8d] tabular-nums">
                    {step.sublabel}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Ramp / Attio hairline-divided metric strip with crisp tabular-nums. */
export interface StatItem {
  label: string;
  value: string | number;
  hint?: string;
  testId?: string;
  tone?: "default" | "green" | "blue" | "amber" | "orange";
  onClick?: () => void;
  active?: boolean;
}

export function PortalStatStrip({
  items,
  className,
}: {
  items: StatItem[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-xl border border-[#ebecee] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#ebecee]",
        items.length === 2
          ? "sm:grid-cols-2"
          : items.length === 3
            ? "sm:grid-cols-3"
            : "sm:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      {items.map((item) => {
        const dotClass =
          item.tone === "green"
            ? "bg-[#02ad6e]"
            : item.tone === "blue"
              ? "bg-[#266df0]"
              : item.tone === "amber"
                ? "bg-[#f59e0b]"
                : item.tone === "orange"
                  ? "bg-[#f97316]"
                  : null;
        const Wrapper = item.onClick ? "button" : "div";
        return (
          <Wrapper
            key={item.label}
            type={item.onClick ? "button" : undefined}
            data-testid={item.testId}
            onClick={item.onClick}
            className={cn(
              "px-5 py-4 text-left transition-colors",
              item.onClick && "cursor-pointer hover:bg-[#fafafb]",
              item.active && "bg-[#f7f8fa]",
            )}
          >
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#707277]">
              {dotClass && <span aria-hidden className={cn("size-1.5 rounded-full", dotClass)} />}
              <span>{item.label}</span>
            </div>
            <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.025em] text-[#101112] tabular-nums">
              {item.value}
            </div>
            {item.hint && (
              <div className="mt-1.5 text-[12px] text-[#898a8d] truncate">{item.hint}</div>
            )}
          </Wrapper>
        );
      })}
    </div>
  );
}

/** Extraordinary-style hairline-divided task / action row. */
export function PortalTaskRow({
  done = false,
  inProgress = false,
  title,
  subtitle,
  right,
  onClick,
  testId,
  className,
}: {
  done?: boolean;
  inProgress?: boolean;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  onClick?: () => void;
  testId?: string;
  className?: string;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      data-testid={testId}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors",
        onClick && "cursor-pointer hover:bg-[#fafafb]",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-[18px] shrink-0 items-center justify-center rounded-full transition-colors",
          done
            ? "bg-[#4f6bed] text-white"
            : inProgress
              ? "border-2 border-[#f97316] bg-[#fff0e5]"
              : "border border-[#cfd2d7] bg-white",
        )}
      >
        {done && <Check className="size-3" strokeWidth={2.75} />}
        {!done && inProgress && <span className="size-1.5 rounded-full bg-[#f97316]" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium text-[#101112] leading-snug">{title}</div>
        {subtitle && <div className="mt-0.5 text-[12.5px] text-[#707277] truncate">{subtitle}</div>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </Tag>
  );
}
