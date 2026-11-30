import * as React from "react"
import { Loader2, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: React.ReactNode
  description?: string
  icon?: React.ReactNode
  trend?: React.ReactNode
  loading?: boolean
  tone?: "default" | "success" | "warning" | "danger" | "info"
  className?: string
}

const toneStyles = {
  default: {
    card: "bg-gradient-to-br from-emerald-50/90 via-white to-white dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900 border-emerald-200/80 dark:border-emerald-800/50 hover:border-emerald-400",
    iconBox: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-md shadow-emerald-600/25",
    trendText: "text-emerald-700 dark:text-emerald-300",
  },
  success: {
    card: "bg-gradient-to-br from-teal-50/90 via-white to-white dark:from-teal-950/35 dark:via-slate-900 dark:to-slate-900 border-teal-200/80 dark:border-teal-800/50 hover:border-teal-400",
    iconBox: "bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-600/25",
    trendText: "text-teal-700 dark:text-teal-300",
  },
  warning: {
    card: "bg-gradient-to-br from-amber-50/90 via-white to-white dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900 border-amber-200/80 dark:border-amber-800/50 hover:border-amber-400",
    iconBox: "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25",
    trendText: "text-amber-700 dark:text-amber-300",
  },
  danger: {
    card: "bg-gradient-to-br from-rose-50/90 via-white to-white dark:from-rose-950/35 dark:via-slate-900 dark:to-slate-900 border-rose-200/80 dark:border-rose-800/50 hover:border-rose-400",
    iconBox: "bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25",
    trendText: "text-rose-700 dark:text-rose-300",
  },
  info: {
    card: "bg-gradient-to-br from-sky-50/90 via-white to-white dark:from-sky-950/35 dark:via-slate-900 dark:to-slate-900 border-sky-200/80 dark:border-sky-800/50 hover:border-sky-400",
    iconBox: "bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25",
    trendText: "text-sky-700 dark:text-sky-300",
  },
} as const

export function StatCard({
  label,
  value,
  description,
  icon,
  trend,
  loading = false,
  tone = "default",
  className,
}: StatCardProps) {
  const styles = toneStyles[tone]

  return (
    <article
      className={cn(
        "relative rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        styles.card,
        className
      )}
      aria-busy={loading}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300">{label}</p>
        {icon && (
          <div
            className={cn("grid size-10 shrink-0 place-items-center rounded-xl", styles.iconBox)}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
        {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Chargement" />}
      </div>
      <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
        {loading ? <span className="inline-block h-7 w-20 animate-pulse rounded-md bg-muted" aria-label="Chargement" /> : value}
      </p>
      {(description || trend) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 dark:border-slate-800/80 pt-2.5 text-xs text-slate-600 dark:text-slate-400">
          {description && <span className="font-medium">{description}</span>}
          {trend && (
            <span className={cn("inline-flex items-center gap-1 font-bold", styles.trendText)}>
              <TrendingUp aria-hidden="true" className="size-3.5" />
              {trend}
            </span>
          )}
        </div>
      )}
    </article>
  )
}
