import { AuthPage } from '../../../pages/AuthPage'
import { LoginForm } from '../components/LoginForm'

export function LoginPage() {
  return (
    <AuthPage mode="login">
      <LoginForm />
    </AuthPage>
  )
}
