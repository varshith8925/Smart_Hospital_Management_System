import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  forwardRef,
  useEffect,
  useRef,
  useState,
} from 'react'
import { AlertCircle, Check, ChevronLeft, ChevronRight, X } from 'lucide-react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  iconOnly?: boolean
}

const buttonStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-700 text-white shadow-sm hover:bg-brand-800 disabled:bg-slate-300',
  secondary:
    'border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 disabled:text-slate-400',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-slate-300',
}

export function Button({
  variant = 'primary',
  size = 'md',
  iconOnly = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed ${size === 'sm' ? 'px-3 text-sm' : 'px-4 text-sm'} ${iconOnly ? 'w-10 px-0' : ''} ${buttonStyles[variant]} ${className}`}
      type={type}
      {...props}
    />
  )
}

interface FieldProps {
  label: string
  hint?: string
  error?: string
  id: string
}

type InputProps = InputHTMLAttributes<HTMLInputElement> &
  FieldProps & {
    endAdornment?: ReactNode
  }

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className = '', endAdornment, ...props },
  ref,
) {
  return (
    <div className="grid gap-1.5 text-sm font-medium text-slate-700">
      <label htmlFor={id}>{label}</label>
      <span className="relative block">
        <input
          className={`min-h-11 w-full rounded-xl border bg-white px-3.5 text-sm font-normal text-slate-900 shadow-sm placeholder:text-slate-400 ${endAdornment ? 'pr-11' : ''} ${error ? 'border-red-400' : 'border-slate-200'} ${className}`}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          ref={ref}
          {...props}
        />
        {endAdornment ? (
          <span className="absolute inset-y-0 right-2 flex items-center">
            {endAdornment}
          </span>
        ) : null}
      </span>
      {error ? (
        <span className="text-xs font-normal text-red-700" id={`${id}-error`}>
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs font-normal text-slate-500" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
    </div>
  )
})

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps

export function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  ...props
}: TextareaProps) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700" htmlFor={id}>
      {label}
      <textarea
        className={`min-h-28 w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm font-normal text-slate-900 shadow-sm placeholder:text-slate-400 ${error ? 'border-red-400' : 'border-slate-200'} ${className}`}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {error ? (
        <span className="text-xs font-normal text-red-700" id={`${id}-error`}>
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs font-normal text-slate-500" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
    </label>
  )
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> &
  FieldProps & {
    children: ReactNode
  }

export function Select({
  label,
  hint,
  error,
  id,
  className = '',
  children,
  ...props
}: SelectProps) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700" htmlFor={id}>
      {label}
      <select
        className={`min-h-11 w-full rounded-xl border bg-white px-3.5 text-sm font-normal text-slate-900 shadow-sm ${error ? 'border-red-400' : 'border-slate-200'} ${className}`}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <span className="text-xs font-normal text-red-700" id={`${id}-error`}>
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs font-normal text-slate-500" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
    </label>
  )
}

interface ChoiceProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

export const Checkbox = forwardRef<HTMLInputElement, ChoiceProps>(function Checkbox(
  { label, className = '', ...props },
  ref,
) {
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-slate-700">
      <input
        className={`size-4 accent-brand-700 ${className}`}
        type="checkbox"
        ref={ref}
        {...props}
      />
      {label}
    </label>
  )
})

export const Radio = forwardRef<HTMLInputElement, ChoiceProps>(function Radio(
  { label, className = '', ...props },
  ref,
) {
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-slate-700">
      <input
        className={`size-4 accent-brand-700 ${className}`}
        ref={ref}
        type="radio"
        {...props}
      />
      {label}
    </label>
  )
})

interface CardProps {
  children: ReactNode
  className?: string
  title?: string
  description?: string
  action?: ReactNode
}

export function Card({ children, className = '', title, description, action }: CardProps) {
  return (
    <section
      className={`min-w-0 rounded-card border border-slate-200/90 bg-white shadow-card ${className}`}
    >
      {title || description || action ? (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            {title ? <h2 className="font-semibold text-navy-950">{title}</h2> : null}
            {description ? (
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            ) : null}
          </div>
          {action}
        </header>
      ) : null}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'brand'

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: BadgeTone
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-50 text-emerald-800',
    warning: 'bg-amber-50 text-amber-800',
    error: 'bg-red-50 text-red-800',
    info: 'bg-blue-50 text-blue-800',
    brand: 'bg-brand-50 text-brand-800',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  )
}

interface AvatarProps {
  name?: string
  src?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Avatar({ name, src, size = 'md', className = '' }: AvatarProps) {
  const dimensions = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg' }
  const initials = name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return src ? (
    <img
      alt={name ?? ''}
      className={`rounded-full object-cover ${dimensions[size]} ${className}`}
      src={src}
    />
  ) : (
    <span
      aria-label={name}
      className={`inline-grid shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800 ${dimensions[size]} ${className}`}
      role={name ? 'img' : undefined}
    >
      {initials || '?'}
    </span>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const dialog = dialogRef.current
    const getFocusableElements = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      )
    const focusableElements = getFocusableElements()
    if (focusableElements[0]) focusableElements[0].focus()
    else dialog?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const elements = getFocusableElements()
      const first = elements[0]
      const last = elements[elements.length - 1]
      if (!first || !last) {
        event.preventDefault()
        dialog?.focus()
      } else if (!dialog?.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [open])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-xl"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-navy-950" id="modal-title">
            {title}
          </h2>
          <Button aria-label="Close dialog" iconOnly onClick={onClose} variant="ghost">
            <X aria-hidden="true" className="size-5" />
          </Button>
        </header>
        <div className="p-5">{children}</div>
      </section>
    </div>
  )
}

export function Dropdown({
  label,
  children,
}: {
  label: ReactNode
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation()
          setOpen(false)
          triggerRef.current?.focus()
        }
      }}
    >
      <button
        aria-expanded={open}
        className="inline-flex min-h-10 items-center rounded-xl focus-visible:outline"
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        type="button"
      >
        {label}
      </button>
      {open ? (
        <>
          <button
            aria-label="Close menu"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
            type="button"
          />
          <div className="absolute right-0 z-20 mt-2 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
            {children}
          </div>
        </>
      ) : null}
    </div>
  )
}

export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div aria-label="Sections" className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
      {tabs.map((tab) => (
        <button
          aria-selected={tab.value === value}
          className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium ${tab.value === value ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          key={tab.value}
          onClick={() => onChange(tab.value)}
          role="tab"
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function Table({
  headers,
  children,
}: {
  headers: string[]
  children: ReactNode
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[600px] border-collapse text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {headers.map((header) => (
              <th className="px-4 py-3 font-semibold" key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  )
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 text-sm">
      <span className="text-slate-500">
        Page {page} of {pageCount}
      </span>
      <div className="flex gap-2">
        <Button
          aria-label="Previous page"
          disabled={page <= 1}
          iconOnly
          onClick={() => onPageChange(page - 1)}
          variant="secondary"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Button>
        <Button
          aria-label="Next page"
          disabled={page >= pageCount}
          iconOnly
          onClick={() => onPageChange(page + 1)}
          variant="secondary"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </nav>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-100 ${className}`} />
}

export function LoadingSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span aria-label={label} className="inline-flex items-center gap-2 text-sm text-slate-600" role="status">
      <span className="size-4 animate-spin rounded-full border-2 border-slate-200 border-t-brand-700" />
      {label}
    </span>
  )
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string
  description: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center px-4 py-8 text-center">
      <span className="mb-3 grid size-11 place-items-center rounded-full bg-slate-100 text-slate-500">
        {icon ?? <Check aria-hidden="true" className="size-5" />}
      </span>
      <h3 className="font-medium text-slate-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
}: {
  title?: string
  description: string
  onRetry?: () => void
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center px-4 py-8 text-center">
      <AlertCircle aria-hidden="true" className="mb-3 size-8 text-red-600" />
      <h3 className="font-medium text-slate-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
      {onRetry ? (
        <Button className="mt-4" onClick={onRetry} variant="secondary">
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmDisabled = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  confirmDisabled?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onCancel} variant="secondary">
          Cancel
        </Button>
        <Button disabled={confirmDisabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
