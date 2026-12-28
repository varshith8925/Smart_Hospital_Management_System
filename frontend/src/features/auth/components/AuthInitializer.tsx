import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { notifications } from '../../../components/common/notifications'
import { getAuthErrorMessage, isAuthError } from '../authErrors'
import { initializeAuth, selectAuthStatus } from '../authSlice'

export function AuthInitializer() {
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectAuthStatus)
  const location = useLocation()
  const navigate = useNavigate()
  const started = useRef(false)
  const previousStatus = useRef(status)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void dispatch(initializeAuth())
      .unwrap()
      .catch((error: unknown) => {
        if (isAuthError(error) && error.status === 401) return
        if (
          isAuthError(error) &&
          error.status !== undefined &&
          [403, 404, 409, 500].includes(error.status)
        ) {
          return
        }
        notifications.error(getAuthErrorMessage(error))
      })
  }, [dispatch])

  useEffect(() => {
    if (
      previousStatus.current === 'authenticated' &&
      status === 'unauthenticated' &&
      location.pathname !== '/login' &&
      location.pathname !== '/register'
    ) {
      navigate('/login', {
        replace: true,
        state: { from: location },
      })
    }
    previousStatus.current = status
  }, [location, navigate, status])

  return null
}
