import { useState } from 'react'
import { login, setToken } from '../api'
import AuthLayout, { AuthField, UserIcon, LockIcon, EyeIcon, AlertIcon } from './AuthLayout'

function AuthAdminLogin({ onBack, onLoginSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Enter the admin username and password.')
      return
    }
    setLoading(true)
    try {
      const user = await login(username.trim(), password)
      if (user.role !== 'ADMIN') {
        setToken(null)
        throw new Error('This is not an admin account.')
      }
      onLoginSuccess(user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="au-card">
        <h1 className="au-title">Admin login</h1>
        <p className="au-subtitle">Sign in to review account registrations</p>

        <form onSubmit={handleSubmit}>
          <AuthField
            label="Username"
            icon={<UserIcon />}
            type="text"
            value={username}
            placeholder="Enter the admin username"
            autoComplete="username"
            onChange={setUsername}
          />
          <AuthField
            label="Password"
            icon={<LockIcon />}
            type={showPassword ? 'text' : 'password'}
            value={password}
            placeholder="Enter the admin password"
            autoComplete="current-password"
            onChange={setPassword}
            trailing={
              <button
                type="button"
                className="au-eye"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
              >
                <EyeIcon open={showPassword} />
              </button>
            }
          />

          {error && (
            <div className="au-alert au-alert-error">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="au-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Login as Admin'}
          </button>
        </form>

        <p className="au-footer-text">
          Not an administrator?{' '}
          <a
            href="#"
            className="au-link"
            onClick={(e) => {
              e.preventDefault()
              onBack()
            }}
          >
            Back to login
          </a>
        </p>
      </div>
    </AuthLayout>
  )
}

export default AuthAdminLogin
