function Navbar({ profile, navigate, onLogout }) {
  const isTeacher = profile.role === 'teacher'

  return (
    <header className="topbar">
      <button className="brand" onClick={() => navigate(isTeacher ? '/teacher' : '/student')}>
        <span className="brand-mark">t</span>
        <span>testUP</span>
      </button>
      <nav className="topbar-nav" aria-label="Main navigation">
        {isTeacher ? (
          <>
            <button onClick={() => navigate('/teacher')}>Overview</button>
            <button onClick={() => navigate('/teacher/analytics')}>Analytics</button>
          </>
        ) : (
          <>
            <button onClick={() => navigate('/student')}>Dashboard</button>
            <button onClick={() => navigate('/student/analytics')}>Analytics</button>
          </>
        )}
      </nav>
      <div className="account-menu">
        <div className="account-copy">
          <strong>{profile.name}</strong>
          <span>{isTeacher ? 'Teacher' : 'Student'}</span>
        </div>
        <button className="button button-outline button-small" onClick={onLogout}>Log out</button>
      </div>
    </header>
  )
}

export default Navbar