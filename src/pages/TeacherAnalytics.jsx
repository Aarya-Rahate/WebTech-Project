import { useMemo } from 'react'
import {
  getMissedQuestions,
  getScoreProgress,
  getStudentTopicAnalytics,
  getTestAnalytics,
  getTopicMastery,
} from '../utils'

function TeacherAnalytics({ results }) {
  const classTopics = useMemo(() => getTopicMastery(results), [results])
  const performanceRows = useMemo(() => getStudentTopicAnalytics(results), [results])
  const testAnalytics = useMemo(() => getTestAnalytics(results), [results])
  const missedQuestions = useMemo(() => getMissedQuestions(results, 10), [results])
  const scoreProgress = useMemo(() => getScoreProgress(results), [results])
  const average = scoreProgress.length
    ? Math.round(scoreProgress.reduce((sum, item) => sum + item.percentage, 0) / scoreProgress.length)
    : 0

  return (
    <div className="content-column">
      <section className="welcome-row">
        <h1>Teacher Analytics</h1>
      </section>

      <section className="stats-grid">
        <article className="panel stat-card"><span className="stat-label">Class average</span><strong>{average}%</strong></article>
        <article className="panel stat-card"><span className="stat-label">Assessments</span><strong>{testAnalytics.length}</strong></article>
        <article className="panel stat-card"><span className="stat-label">Submissions</span><strong>{results.length}</strong></article>
        <article className="panel stat-card stat-alert"><span className="stat-label">Weak student topics</span><strong>{performanceRows.filter((row) => row.accuracy < 50).length}</strong></article>
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Class topic mastery</h2></div></div>
        {classTopics.length ? (
          <div className="chart-list">
            {classTopics.map((topic) => (
              <article className="chart-row" key={topic.tag}>
                <div className="chart-row-label"><strong>{topic.tag}</strong><span>{topic.correct} / {topic.total} correct</span></div>
                <div className="simple-bar-track"><span className={topic.accuracy < 50 ? 'progress-weak' : ''} style={{ width: `${topic.accuracy}%` }} /></div>
                <strong className={topic.accuracy < 50 ? 'text-danger' : 'text-success'}>{topic.accuracy}%</strong>
              </article>
            ))}
          </div>
        ) : <div className="empty-inline"><p>No topic results.</p></div>}
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Student performance</h2></div></div>
        {performanceRows.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Student</th><th>Topic</th><th>Correct</th><th>Accuracy</th><th>Status</th></tr></thead>
              <tbody>
                {performanceRows.map((row) => (
                  <tr key={row.key}>
                    <td><strong>{row.studentName}</strong></td>
                    <td><span className="topic-tag">{row.topic}</span></td>
                    <td>{row.correct} / {row.total}</td>
                    <td>{row.accuracy}%</td>
                    <td><span className={`status-badge ${row.accuracy < 50 ? 'status-weak' : 'status-good'}`}>{row.accuracy < 50 ? 'Needs revision' : 'On track'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty-inline"><p>No student performance data.</p></div>}
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Assessment averages</h2></div></div>
        {testAnalytics.length ? (
          <div className="chart-list">
            {testAnalytics.map((test) => (
              <article className="chart-row" key={test.testId}>
                <div className="chart-row-label"><strong>{test.testTitle}</strong><span>{test.attempts} attempts</span></div>
                <div className="simple-bar-track"><span style={{ width: `${test.average}%` }} /></div>
                <strong>{test.average}%</strong>
              </article>
            ))}
          </div>
        ) : <div className="empty-inline"><p>No assessment averages.</p></div>}
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Most-missed questions</h2></div></div>
        {missedQuestions.length ? (
          <ol className="missed-list">
            {missedQuestions.map((item, index) => (
              <li key={item.key}>
                <span className="missed-rank">0{index + 1}</span>
                <div><strong>{item.text}</strong><small>{item.testTitle} · {item.topic}</small></div>
                <span className="missed-count">{item.missRate}% missed · {item.missed}/{item.total}</span>
              </li>
            ))}
          </ol>
        ) : <div className="empty-inline"><p>No missed questions.</p></div>}
      </section>
    </div>
  )
}

export default TeacherAnalytics
