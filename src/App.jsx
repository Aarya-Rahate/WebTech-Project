import { useCallback, useEffect, useRef, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { getDoc, doc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { loadDashboardData } from './data'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import TeacherDashboard from './pages/TeacherDashboard'
import CreateTest from './pages/CreateTest'
import StudentDashboard from './pages/StudentDashboard'
import TakeTest from './pages/TakeTest'
import Results from './pages/Results'
import StudentAnalytics from './pages/StudentAnalytics'
import TeacherAnalytics from './pages/TeacherAnalytics'
import './App.css'

function readRoute() {
  return `${window.location.pathname}${window.location.search}`
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [profile, setProfile] = useState(null)
  const [tests, setTests] = useState([])
  const [results, setResults] = useState([])
  const [people, setPeople] = useState([])
  const [loading, setLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)
  const [error, setError] = useState('')
  const registrationInProgressRef = useRef(false)

  const navigate = useCallback((path) => {
    window.history.pushState({}, '', path)
    setRoute(readRoute())
    setError('')
  }, [])

  useEffect(() => {
    const handlePopState = () => setRoute(readRoute())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    return onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setProfile(null)
        setTests([])
        setResults([])
        setPeople([])
        setDataLoading(false)
        setLoading(false)
        return
      }

      if (registrationInProgressRef.current) return

      try {
        setDataLoading(true)
        const profileSnapshot = await getDoc(doc(db, 'users', currentUser.uid))
        if (auth.currentUser?.uid !== currentUser.uid) return
        if (!profileSnapshot.exists()) {
          await signOut(auth)
          setProfile(null)
          setError('Your account profile could not be found. Please contact your teacher.')
          setDataLoading(false)
          setLoading(false)
          return
        }
        setProfile({ uid: currentUser.uid, ...profileSnapshot.data() })
        setError('')
        setLoading(false)
      } catch (authError) {
        if (auth.currentUser?.uid !== currentUser.uid) return
        setError(authError.message || 'Could not load your account.')
        setProfile(null)
        setDataLoading(false)
        setLoading(false)
      }
    })
  }, [])

  const loadData = useCallback(async () => {
    if (!profile) {
      return
    }

    try {
      const data = await loadDashboardData(profile)
      setTests(data.tests)
      setResults(data.results)
      setPeople(data.people)
      setError('')
    } catch (dataError) {
      setError(dataError.message || 'Could not load testUP data.')
    } finally {
      setDataLoading(false)
    }
  }, [profile])

  useEffect(() => {
    const request = window.setTimeout(() => {
      void loadData()
    }, 0)
    return () => window.clearTimeout(request)
  }, [loadData])

  const handleLogout = async () => {
    try {
      await signOut(auth)
      navigate('/')
    } catch (logoutError) {
      setError(logoutError.message || 'Could not log out.')
    }
  }

  const isTeacher = profile?.role === 'teacher'
  const dashboardPath = isTeacher ? '/teacher' : '/student'
  const currentPath = route.split('?')[0]
  const wrongRolePath = profile && (
    (isTeacher && currentPath.startsWith('/student')) ||
    (!isTeacher && currentPath.startsWith('/teacher'))
  )

  useEffect(() => {
    if (profile && (currentPath === '/' || currentPath === '/login' || wrongRolePath)) {
      window.location.replace(dashboardPath)
    }
  }, [profile, currentPath, wrongRolePath, dashboardPath])

  if (loading) {
    return <main className="loading-screen">Loading…</main>
  }

  if (!profile) {
    return (
      <Login
        error={error}
        setError={setError}
        registrationInProgressRef={registrationInProgressRef}
      />
    )
  }

  if (dataLoading || currentPath === '/' || currentPath === '/login' || wrongRolePath) {
    return <main className="loading-screen">Loading…</main>
  }

  let page
  if (isTeacher && currentPath === '/teacher') {
    page = (
      <TeacherDashboard
        tests={tests}
        results={results}
        navigate={navigate}
        refresh={loadData}
        setError={setError}
      />
    )
  } else if (isTeacher && currentPath === '/teacher/analytics') {
    page = (
      <TeacherAnalytics
        results={results}
      />
    )
  } else if (isTeacher && currentPath === '/teacher/create-test') {
    page = (
      <CreateTest
        tests={tests}
        profile={profile}
        navigate={navigate}
        refresh={loadData}
        setError={setError}
      />
    )
  } else if (!isTeacher && currentPath === '/student') {
    page = (
      <StudentDashboard
        tests={tests}
        results={results}
        teachers={people}
        profile={profile}
        navigate={navigate}
      />
    )
  } else if (!isTeacher && currentPath === '/student/analytics') {
    page = (
      <StudentAnalytics
        results={results}
      />
    )
  } else if (!isTeacher && currentPath.startsWith('/student/take-test/')) {
    const testId = currentPath.split('/').pop()
    page = (
      <TakeTest
        test={tests.find((item) => item.id === testId)}
        profile={profile}
        navigate={navigate}
        refresh={loadData}
        setError={setError}
      />
    )
  } else if (currentPath.startsWith('/results/')) {
    const resultId = currentPath.split('/').pop()
    const result = results.find((item) => item.id === resultId)
    const test = tests.find((item) => item.id === result?.testId)
    page = (
      <Results
        result={result}
        test={test}
        isTeacher={isTeacher}
        refresh={loadData}
        setError={setError}
      />
    )
  } else {
    page = (
      <section className="panel empty-state">
        <h1>Page not found</h1>
      </section>
    )
  }

  return (
    <>
      <Navbar profile={profile} navigate={navigate} onLogout={handleLogout} />
      {error && (
        <div className="global-alert" role="alert">
          <span>{error}</span>
          <button aria-label="Dismiss message" onClick={() => setError('')}>×</button>
        </div>
      )}
      <main className="page-shell">{page}</main>
    </>
  )
}

export default App
