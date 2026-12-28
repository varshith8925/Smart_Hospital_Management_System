import { AuthPage } from '../../../pages/AuthPage'
import { RegisterForm } from '../components/RegisterForm'

export function RegisterPage() {
  return (
    <AuthPage mode="register">
      <RegisterForm />
    </AuthPage>
  )
}
