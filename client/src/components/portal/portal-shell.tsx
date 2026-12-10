import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PortalAvatar } from "./portal-primitives";

export interface PortalNavItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  dotColor?: "green" | "orange" | "blue" | "amber" | "grey" | "purple";
  count?: number | string;
  active?: boolean;
  onClick?: () => void;
  href?: string;
  testId?: string;
}

export interface PortalNavSection {
  title?: string;
  items: PortalNavItem[];
}

export interface PortalBreadcrumb {
  label: string;
  onClick?: () => void;
  href?: string;
}

export interface PortalUser {
  name: string;
  subtitle?: string;
  badge?: string;
}

const DOT_COLOR_MAP: Record<NonNullable<PortalNavItem["dotColor"]>, string> = {
  green: "bg-[#02ad6e]",
  orange: "bg-[#f97316]",
  blue: "bg-[#266df0]",
  amber: "bg-[#f59e0b]",
  grey: "bg-[#898a8d]",
  purple: "bg-[#864aff]",
};

export function PortalShell({
  brandLabel,
  brandSublabel,
  sections,
  breadcrumbs,
  topBarCenter,
  topBarActions,
  user,
  onUserClick,
  userActive = false,
  onLogout,
  logoutTestId,
  sidebarFooterExtra,
  pageTestId,
  fullBleed = false,
  children,
}: {
  brandLabel: string;
  brandSublabel?: string;
  sections: PortalNavSection[];
  breadcrumbs: PortalBreadcrumb[];
  topBarCenter?: ReactNode;
  topBarActions?: ReactNode;
  user?: PortalUser;
  onUserClick?: () => void;
  userActive?: boolean;
  onLogout?: () => void;
  logoutTestId?: string;
  sidebarFooterExtra?: ReactNode;
  pageTestId?: string;
  fullBleed?: boolean;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#f7f7f8]">
      {/* Brand header — Extraordinary + Exude style */}
      <div
        className={cn(
          "flex h-12 shrink-0 items-center border-b border-[#ebecee]",
          collapsed && !isMobile ? "justify-center px-0" : "justify-between px-3.5",
        )}
      >
        {collapsed && !isMobile ? (
          <button
            type="button"
            aria-label="Expand sidebar"
            title="Expand sidebar"
            onClick={() => setCollapsed(false)}
            className="hidden lg:flex size-8 items-center justify-center rounded-md text-[#707277] transition-colors hover:bg-black/[0.05] hover:text-[#101112]"
          >
            <ChevronsRight className="size-4" />
          </button>
        ) : (
          <>
            <a
              href="/"
              className="flex min-w-0 items-center gap-2.5 text-[#101112] transition-opacity hover:opacity-80"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#101112] text-[11px] font-semibold tracking-tight text-white">
                ND
              </span>
              <span className="min-w-0 truncate">
                <span className="block truncate text-[13px] font-semibold tracking-[-0.015em] text-[#101112] leading-tight">
                  {brandLabel}
                </span>
                {brandSublabel && (
                  <span className="block truncate text-[11px] text-[#707277] leading-tight">
                    {brandSublabel}
                  </span>
                )}
              </span>
            </a>
            {isMobile ? (
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="flex size-7 items-center justify-center rounded-md text-[#707277] hover:bg-black/[0.04] hover:text-[#101112]"
              >
                <X className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                onClick={() => setCollapsed(true)}
                className="hidden lg:flex size-7 shrink-0 items-center justify-center rounded-md text-[#707277] transition-colors hover:bg-black/[0.05] hover:text-[#101112]"
              >
                <ChevronsLeft className="size-3.5" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {sections.map((section, sectionIndex) => (
          <div key={section.title ?? `sec-${sectionIndex}`}>
            {section.title && (!collapsed || isMobile) && (
              <div className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">
                {section.title}
              </div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const dotClass = item.dotColor ? DOT_COLOR_MAP[item.dotColor] : null;
                const classes = cn(
                  "flex w-full items-center gap-2.5 rounded-lg text-[13.5px] transition-all duration-150",
                  collapsed && !isMobile ? "h-8 justify-center px-0" : "h-8 px-2.5",
                  item.active
                    ? "p-nav-active text-[#101112]"
                    : "font-normal text-[#4c4e52] hover:bg-black/[0.035] hover:text-[#101112]",
                );

                const inner = (
                  <>
                    {Icon ? (
                      <Icon
                        aria-hidden
                        className={cn(
                          "size-4 shrink-0",
                          item.active ? "text-[#101112]" : "text-[#707277]",
                        )}
                        strokeWidth={1.7}
                      />
                    ) : dotClass ? (
                      <span
                        aria-hidden
                        className={cn("ml-1 size-1.5 shrink-0 rounded-full", dotClass)}
                      />
                    ) : null}
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                        {item.count !== undefined && (
                          <span className="shrink-0 text-[11.5px] font-medium text-[#898a8d] tabular-nums">
                            {item.count}
                          </span>
                        )}
                      </>
                    )}
                  </>
                );

                return (
                  <li key={item.id}>
                    {item.href ? (
                      <a
                        href={item.href}
                        data-testid={item.testId}
                        title={collapsed && !isMobile ? item.label : undefined}
                        onClick={() => isMobile && setMobileOpen(false)}
                        className={classes}
                      >
                        {inner}
                      </a>
                    ) : (
                      <button
                        type="button"
                        data-testid={item.testId}
                        title={collapsed && !isMobile ? item.label : undefined}
                        onClick={() => {
                          item.onClick?.();
                          if (isMobile) setMobileOpen(false);
                        }}
                        className={classes}
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Sidebar footer */}
      <div className="shrink-0 border-t border-[#ebecee] p-2.5 space-y-1.5">
        {sidebarFooterExtra && (!collapsed || isMobile) && <div>{sidebarFooterExtra}</div>}
        {user && (
          <div
            className={cn(
              "flex items-center gap-1 rounded-lg",
              collapsed && !isMobile ? "justify-center" : "",
            )}
          >
            {onUserClick ? (
              <button
                type="button"
                data-testid="button-portal-settings"
                onClick={() => {
                  onUserClick();
                  if (isMobile) setMobileOpen(false);
                }}
                title={collapsed && !isMobile ? `${user.name} — Settings` : "Account settings"}
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1.5 text-left transition-all duration-150",
                  collapsed && !isMobile ? "justify-center px-0 size-8 flex-none" : "px-2",
                  userActive
                    ? "p-nav-active text-[#101112]"
                    : "hover:bg-black/[0.04]",
                )}
              >
                <PortalAvatar name={user.name} size="sm" tone="ink" />
                {(!collapsed || isMobile) && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-[#101112] leading-tight">
                      {user.name}
                    </div>
                    {user.subtitle && (
                      <div className="truncate text-[11px] text-[#707277] leading-tight mt-0.5">
                        {user.subtitle}
                      </div>
                    )}
                  </div>
                )}
              </button>
            ) : (
              <div
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1.5",
                  collapsed && !isMobile ? "justify-center px-0" : "px-2",
                )}
              >
                <PortalAvatar name={user.name} size="sm" tone="ink" />
                {(!collapsed || isMobile) && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-[#101112] leading-tight">
                      {user.name}
                    </div>
                    {user.subtitle && (
                      <div className="truncate text-[11px] text-[#707277] leading-tight mt-0.5">
                        {user.subtitle}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {onLogout && (!collapsed || isMobile) && (
              <button
                type="button"
                data-testid={logoutTestId}
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#707277] transition-colors hover:bg-black/[0.05] hover:text-[#101112]"
              >
                <LogOut className="size-3.5" />
              </button>
            )}
          </div>
        )}
        {onLogout && collapsed && !isMobile && (
          <button
            type="button"
            data-testid={logoutTestId}
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="mx-auto flex size-8 items-center justify-center rounded-lg text-[#707277] hover:bg-black/[0.05] hover:text-[#101112]"
          >
            <LogOut className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      data-testid={pageTestId}
      className="nd-portal flex min-h-screen w-full bg-white text-[#101112]"
    >
      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="fixed inset-0 bg-black/25 backdrop-blur-[1px]" />
          <aside
            className="relative z-10 w-[256px] max-w-[82vw] border-r border-[#ebecee] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop sticky sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 border-r border-[#ebecee] transition-[width] duration-200 sticky top-0 h-screen",
          collapsed ? "w-[56px]" : "w-[244px]",
        )}
      >
        {renderNavContent(false)}
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {/* 48px Crisp Top Bar */}
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#ebecee] bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/85 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="flex lg:hidden size-8 items-center justify-center rounded-md text-[#4c4e52] hover:bg-black/[0.04]"
            >
              <Menu className="size-4" />
            </button>
            <nav aria-label="Breadcrumb" className="min-w-0">
              <ol className="flex items-center gap-1.5 text-[13px]">
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <li key={`${crumb.label}-${idx}`} className="flex min-w-0 items-center gap-1.5">
                      {idx > 0 && <span className="text-[#cfd2d7]">/</span>}
                      {crumb.href && !isLast ? (
                        <a
                          href={crumb.href}
                          className="truncate text-[#707277] transition-colors hover:text-[#101112]"
                        >
                          {crumb.label}
                        </a>
                      ) : crumb.onClick && !isLast ? (
                        <button
                          type="button"
                          onClick={crumb.onClick}
                          className="truncate text-[#707277] transition-colors hover:text-[#101112]"
                        >
                          {crumb.label}
                        </button>
                      ) : (
                        <span
                          className={cn(
                            "truncate",
                            isLast ? "font-medium text-[#101112]" : "text-[#707277]",
                          )}
                        >
                          {crumb.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          {topBarCenter && <div className="hidden md:flex items-center">{topBarCenter}</div>}

          {topBarActions && (
            <div className="flex shrink-0 items-center gap-2">{topBarActions}</div>
          )}
        </header>

        {/* Main canvas */}
        <main className={cn("flex-1 min-w-0", !fullBleed && "px-5 py-7 lg:px-10 lg:py-8")}>
          {children}
        </main>
      </div>
    </div>
  );
}
