import { Toaster } from 'react-hot-toast'
import AppRoutes from './routes/AppRoutes'

function App() {
  return (
    <>
      <AppRoutes />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--toast-surface)',
            border: '1px solid var(--theme-border)',
            color: 'var(--theme-text)',
          },
        }}
      />
    </>
  )
}

export default App
