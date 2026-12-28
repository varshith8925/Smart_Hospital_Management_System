import { Activity } from 'lucide-react'
import { LoadingSpinner } from '../../../components/ui'

export function AuthLoadingScreen() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-10 py-9 shadow-card">
        <span className="grid size-12 place-items-center rounded-xl bg-brand-700 text-white">
          <Activity aria-hidden="true" className="size-6" />
        </span>
        <LoadingSpinner label="Restoring your secure session" />
      </div>
    </main>
  )
}
