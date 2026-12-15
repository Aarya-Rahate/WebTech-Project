import { useMemo, useState } from 'react'
import { fetchTopicExplanation, formatDate, getTopicMastery } from '../utils'

function StudentDashboard({ tests, results, teachers, profile, navigate }) {
  const [search, setSearch] = useState('')
  const [teacherFilter, setTeacherFilter] = useState('')
  const [topicExplanation, setTopicExplanation] = useState(null)
  const [explanationLoading, setExplanationLoading] = useState(false)

  const mastery = useMemo(() => getTopicMastery(results), [results])
  const weakestTopic = [...mastery].sort((a, b) => a.accuracy - b.accuracy)[0]
  const weakestTopicTag = weakestTopic?.tag
  const loadTopicExplanation = async () => {
    if (!weakestTopicTag) return
    setExplanationLoading(true)
    setTopicExplanation(null)
    try {
      setTopicExplanation(await fetchTopicExplanation(weakestTopicTag))
    } catch {
      setTopicExplanation(null)
    } finally {
      setExplanationLoading(false)
    }
  }
  const recentResults = [...results].sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt))
  const latestResult = recentResults[recentResults.length - 1]
  const previousResult = recentResults[recentResults.length - 2]
  const scoreChange = latestResult && previousResult
    ? (latestResult.percentage || 0) - (previousResult.percentage || 0)
    : null

  const filteredTests = tests.filter((test) => {
    const topics = (test.questions || []).map((question) => question.tag)
    const matchesText = `${test.title} ${test.description || ''} ${topics.join(' ')} ${test.teacherName || ''}`
      .toLowerCase().includes(search.toLowerCase())
    return matchesText && (!teacherFilter || test.teacherId === teacherFilter)
  })
  const overallAverage = results.length
    ? Math.round(results.reduce((sum, result) => sum + (result.percentage || 0), 0) / results.length)
    : 0

  return (
    <div className="content-column">
      <section className="welcome-row student-welcome">
        <div>
          <h1>Overview</h1>
        </div>
        <div className="student-avatar" aria-hidden="true">{profile.name.charAt(0).toUpperCase()}</div>
      </section>

      <section className="stats-grid student-stats">
        <article className="panel stat-card">
          <span className="stat-label">Overall average</span>
          <strong>{overallAverage}%</strong>
        </article>
        <article className="panel stat-card">
          <span className="stat-label">Tests completed</span>
          <strong>{results.length}</strong>
        </article>
        <article className="panel stat-card">
          <span className="stat-label">Topics on track</span>
          <strong>{mastery.filter((topic) => topic.accuracy >= 50).length}</strong>
        </article>
        <article className="panel stat-card stat-alert">
          <span className="stat-label">Needs revision</span>
          <strong>{mastery.filter((topic) => topic.accuracy < 50).length}</strong>
        </article>
      </section>

      {mastery.length > 0 && (
        <section className="analysis-insight-grid">
          <article className="panel insight-card">
            <span className="stat-label">Needs the most work</span>
            <strong>{weakestTopic.tag}</strong>
            <small>{weakestTopic.accuracy}% accuracy</small>
            {explanationLoading ? (
              <small>Loading a study summary…</small>
            ) : topicExplanation ? (
              <div className="topic-explanation">
                <p>{topicExplanation.extract}</p>
                {topicExplanation.url && (
                  <a href={topicExplanation.url} target="_blank" rel="noreferrer">
                    Read more
                  </a>
                )}
              </div>
            ) : (
              <button className="text-button" type="button" onClick={loadTopicExplanation}>
                Show study summary
              </button>
            )}
          </article>
          <article className="panel insight-card">
            <span className="stat-label">Recent progress</span>
            <strong>
              {scoreChange === null
                ? 'No trend yet'
                : `${scoreChange >= 0 ? '+' : ''}${scoreChange}%`}
            </strong>
            <small>{scoreChange === null ? 'Complete 2 tests to compare' : 'Compared with previous test'}</small>
          </article>
        </section>
      )}

      <section className="panel">
        <div className="section-title-row">
          <h2>Assessments</h2>
        </div>
        <div className="filter-controls student-filters">
          <label className="search-field">
            <span className="visually-hidden">Search available tests</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label>
            <span className="visually-hidden">Filter by teacher</span>
            <select value={teacherFilter} onChange={(event) => setTeacherFilter(event.target.value)}>
              <option value="">All teachers</option>
              {teachers.map((teacher) => <option key={teacher.uid} value={teacher.uid}>{teacher.name}</option>)}
            </select>
          </label>
        </div>
        {filteredTests.length ? (
          <div className="test-card-grid">
            {filteredTests.map((test) => {
              const testAttempts = results
                .filter((result) => result.testId === test.id)
                .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
              const attempt = testAttempts[0]
              const topics = [...new Set((test.questions || []).map((question) => question.tag))]
              return (
                <article className="test-card" key={test.id}>
                  <div className="test-card-top">
                    <span className="test-icon" aria-hidden="true">SC</span>
                    {attempt && <span className="status-badge status-complete">Completed</span>}
                  </div>
                  <h3>{test.title}</h3>
                  {test.description && <p className="test-description">{test.description}</p>}
                  <div className="tag-list">{topics.slice(0, 4).map((topic) => <span className="topic-tag" key={topic}>{topic}</span>)}</div>
                  <div className="test-meta">
                    <span>{test.questions?.length || 0} questions</span>
                  </div>
                  <div className="test-card-footer">
                    {test.teacherName && <span>By {test.teacherName}</span>}
                    {attempt ? (
                      <>
                        <button className="button button-outline button-small" onClick={() => navigate(`/results/${attempt.id}`)}>View result</button>
                        <button className="button button-primary button-small" onClick={() => navigate(`/student/take-test/${test.id}`)}>Retake</button>
                      </>
                    ) : (
                      <button className="button button-primary button-small" onClick={() => navigate(`/student/take-test/${test.id}`)}>Take test</button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="empty-inline"><p>No assessments found.</p></div>
        )}
      </section>

      <section className="panel">
        <div className="section-title-row">
          <div>
            <h2>Recent results</h2>
          </div>
        </div>
        {results.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Assessment</th><th>Submitted</th><th>Score</th><th>Result</th><th></th></tr></thead>
              <tbody>
                {results.slice().sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).map((result) => {
                  const needsReview = result.percentage < 50 ||
                    Object.values(result.topicStats || {}).some((topic) => topic.accuracy < 50)
                  return (
                    <tr key={result.id}>
                      <td><strong>{result.testTitle}</strong><small>By {result.teacherName || 'Teacher'}</small></td>
                      <td>{formatDate(result.submittedAt)}</td>
                      <td>{result.score}/{result.total}</td>
                      <td>
                        <span className={`status-badge ${needsReview ? 'status-weak' : 'status-good'}`}>
                          {result.percentage}%{needsReview ? ' · Review' : ''}
                        </span>
                      </td>
                      <td><button className="text-button" onClick={() => navigate(`/results/${result.id}`)}>Details</button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-inline"><p>No results.</p></div>
        )}
      </section>
    </div>
  )
}

export default StudentDashboard