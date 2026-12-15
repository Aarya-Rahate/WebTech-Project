import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'

function Login({ error, setError, registrationInProgressRef }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    let accountCreated = false

    try {
      if (mode === 'signup') {
        registrationInProgressRef.current = true
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
        accountCreated = true
        await updateProfile(credential.user, { displayName: name.trim() })
        await setDoc(doc(db, 'users', credential.user.uid), {
          name: name.trim(),
          email: credential.user.email,
          role,
          createdAt: new Date().toISOString(),
        })
        await signOut(auth)
        setNotice('Account created. Please sign in.')
        setMode('login')
        setPassword('')
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      }
    } catch (submitError) {
      if (accountCreated && auth.currentUser) {
        try {
          await signOut(auth)
        } catch (logoutError) {
          setError(logoutError.message || 'Could not log out after account creation failed.')
          return
        }
      }
      setError(submitError.message || 'We could not complete that request.')
    } finally {
      registrationInProgressRef.current = false
      setBusy(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-card panel">
        <div className="brand brand-static">
          <span className="brand-mark">t</span>
          <span>testUP</span>
        </div>
        <div className="auth-heading">
          <h1>{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
        </div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        {notice && <p className="form-success" role="status">{notice}</p>}
        <form className="form-stack" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              <label>
                Full name
                <input
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength="80"
                />
              </label>
              <label>
                Account type
                <select value={role} onChange={(event) => setRole(event.target.value)}>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </label>
            </>
          )}
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength="6"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="button button-primary button-wide" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">
          {mode === 'login' ? 'New to testUP?' : 'Already have an account?'}{' '}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setError('')
              setNotice('')
            }}
          >
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </section>
    </main>
  )
}

export default Login