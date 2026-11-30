import * as React from "react"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export interface PageHeaderBreadcrumb {
  label: string
  href?: string
}

interface PageHeaderProps {
  title: string
  description?: string
  breadcrumbs?: PageHeaderBreadcrumb[]
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 bg-gradient-to-r from-white via-white to-emerald-50/50 dark:from-[#0D1829] dark:via-[#0D1829] dark:to-emerald-950/30 px-5 py-4 shadow-xs",
        className
      )}
    >
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Fil d'Ariane" className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((breadcrumb, index) => (
              <React.Fragment key={`${breadcrumb.label}-${index}`}>
                {index > 0 && <ChevronRight aria-hidden="true" className="size-3.5 text-slate-400" />}
                {breadcrumb.href ? (
                  <Link
                    href={breadcrumb.href}
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:text-emerald-700 dark:hover:text-emerald-400"
                  >
                    {breadcrumb.label}
                  </Link>
                ) : (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{breadcrumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
