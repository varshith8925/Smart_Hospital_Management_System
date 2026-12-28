import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  icon?: LucideIcon
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  icon: Icon,
}: PageHeaderProps) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>
        ) : null}
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl">
          {Icon ? (
            <Icon aria-hidden="true" className="mr-2 inline size-6 align-[-3px] text-brand-700" />
          ) : null}
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </section>
  )
}
