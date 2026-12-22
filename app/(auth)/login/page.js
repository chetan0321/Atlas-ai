import LoginClient from './LoginClient'

export default async function LoginPage({ searchParams }) {
  const params = await searchParams
  const initialError = params?.error === 'auth_callback_failed'
    ? 'Authentication callback failed. Please try signing in again.'
    : ''

  return <LoginClient initialError={initialError} />
}
