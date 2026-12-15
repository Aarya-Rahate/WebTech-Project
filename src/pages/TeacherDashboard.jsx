import { useMemo, useState } from 'react'
import { deleteDoc, doc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'
import { formatDate, getStudentTopicAnalytics } from '../utils'

function TeacherDashboard({ tests, results, navigate, refresh, setError }) {
  const [testSearch, setTestSearch] = useState('')
  const [expandedResult, setExpandedResult] = useState('')

  const performanceRows = useMemo(() => getStudentTopicAnalytics(results), [results])
  const weakAlertCount = performanceRows.filter((row) => row.accuracy < 50).length

  const filteredTests = tests.filter((test) => (
    `${test.title} ${test.description || ''} ${(test.questions || []).map((question) => question.tag).join(' ')}`
      .toLowerCase().includes(testSearch.toLowerCase())
  ))

  const removeTest = async (testId) => {
    if (!window.confirm('Delete this test and all of its student results?')) return
    try {
      const relatedResults = results.filter((result) => result.testId === testId)
      for (let start = 0; start < relatedResults.length; start += 400) {
        const batch = writeBatch(db)
        relatedResults.slice(start, start + 400).forEach((result) => batch.delete(doc(db, 'results', result.id)))
        await batch.commit()
      }
      await deleteDoc(doc(db, 'tests', testId))
      await refresh()
    } catch (deleteError) {
      setError(deleteError.message || 'The test could not be deleted.')
    }
  }

  const totalTests = tests.length
  const totalSubmissions = results.length
  const average = totalSubmissions
    ? Math.round(results.reduce((sum, result) => sum + (result.percentage || 0), 0) / totalSubmissions)
    : 0

  return (
    <div className="content-column">
      <section className="welcome-row">
        <h1>Overview</h1>
        <button className="button button-primary" onClick={() => navigate('/teacher/create-test')}>
          + Create a test
        </button>
      </section>

      <section className="stats-grid">
        <article className="panel stat-card">
          <span className="stat-label">Published tests</span>
          <strong>{totalTests}</strong>
        </article>
        <article className="panel stat-card">
          <span className="stat-label">Submissions</span>
          <strong>{totalSubmissions}</strong>
        </article>
        <article className="panel stat-card">
          <span className="stat-label">Class average</span>
          <strong>{average}%</strong>
        </article>
        <article className="panel stat-card stat-alert">
          <span className="stat-label">Weak-topic alerts</span>
          <strong>{weakAlertCount}</strong>
        </article>
      </section>

      <section className="panel">
        <div className="section-title-row">
          <div>
            <h2>Tests</h2>
          </div>
          <label className="search-field">
            <span className="visually-hidden">Search tests or topics</span>
            <input
              type="search"
              value={testSearch}
              onChange={(event) => setTestSearch(event.target.value)}
            />
          </label>
        </div>
        {filteredTests.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Test</th><th>Topics</th><th>Questions</th><th>Attempts</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredTests.map((test) => {
                  const topics = [...new Set((test.questions || []).map((question) => question.tag))]
                  return (
                    <tr key={test.id}>
                      <td><strong>{test.title}</strong>{test.description && <small>{test.description}</small>}</td>
                      <td><div className="tag-list">{topics.slice(0, 3).map((topic) => <span className="topic-tag" key={topic}>{topic}</span>)}{topics.length > 3 && <span className="muted">+{topics.length - 3}</span>}</div></td>
                      <td>{test.questions?.length || 0}</td>
                      <td>{results.filter((result) => result.testId === test.id).length}</td>
                      <td className="table-actions">
                        <button className="text-button" onClick={() => navigate(`/teacher/create-test?edit=${test.id}`)}>Edit</button>
                        <button className="text-button danger-text" onClick={() => removeTest(test.id)}>Delete</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-inline"><p>{testSearch ? 'No tests found.' : 'No tests.'}</p></div>
        )}
      </section>

      <section className="panel">
        <div className="section-title-row">
          <div>
            <h2>Recent submissions</h2>
          </div>
        </div>
        {results.length ? (
          <div className="attempt-list">
            {results.slice().sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).map((result) => {
              const isExpanded = expandedResult === result.id
              return (
                <article className="attempt-card" key={result.id}>
                  <div className="attempt-summary">
                    <button className="attempt-toggle" onClick={() => setExpandedResult(isExpanded ? '' : result.id)} aria-expanded={isExpanded}>
                      <span className="expand-icon">{isExpanded ? '−' : '+'}</span>
                      <span><strong>{result.studentName}</strong><small>{result.testTitle} · {formatDate(result.submittedAt)}</small></span>
                    </button>
                    <div className="attempt-score">
                      <strong>{result.percentage}%</strong>
                      <span>{result.score}/{result.total} correct</span>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="attempt-details">
                      <div className="answer-review-list">
                        {(result.answers || []).map((answer) => (
                          <div className={`answer-review-row ${answer.correct ? '' : 'answer-review-wrong'}`} key={answer.questionId}>
                            <span className="answer-mark">{answer.correct ? '✓' : '!'}</span>
                            <div>
                              <strong>{answer.question}</strong>
                              <small>{answer.tag} · Student answered: {answer.studentAnswer || 'No answer'} · Expected: {answer.correctAnswer}</small>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        ) : (
          <div className="empty-inline"><p>No submissions.</p></div>
        )}
      </section>

    </div>
  )
}

export default TeacherDashboard