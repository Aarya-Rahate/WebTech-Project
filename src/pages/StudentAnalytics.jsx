import { useMemo } from 'react'
import {
  getMissedQuestions,
  getScoreProgress,
  getTopicMastery,
  getTopicProgress,
} from '../utils'

function StudentAnalytics({ results }) {
  const mastery = useMemo(() => getTopicMastery(results), [results])
  const scoreProgress = useMemo(() => getScoreProgress(results), [results])
  const topicProgress = useMemo(() => getTopicProgress(results), [results])
  const missedQuestions = useMemo(() => getMissedQuestions(results, 8), [results])

  const overallAverage = scoreProgress.length
    ? Math.round(scoreProgress.reduce((sum, item) => sum + item.percentage, 0) / scoreProgress.length)
    : 0

  return (
    <div className="content-column">
      <section className="welcome-row">
        <h1>My Analytics</h1>
      </section>

      <section className="stats-grid student-stats">
        <article className="panel stat-card"><span className="stat-label">Overall average</span><strong>{overallAverage}%</strong></article>
        <article className="panel stat-card"><span className="stat-label">Assessments taken</span><strong>{scoreProgress.length}</strong></article>
        <article className="panel stat-card"><span className="stat-label">Topics tracked</span><strong>{mastery.length}</strong></article>
        <article className="panel stat-card stat-alert"><span className="stat-label">Needs revision</span><strong>{mastery.filter((topic) => topic.accuracy < 50).length}</strong></article>
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Topic mastery</h2></div></div>
        {mastery.length ? (
          <div className="chart-list">
            {mastery.map((topic) => (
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
        <div className="section-title-row"><div><h2>Score progress</h2></div></div>
        {scoreProgress.length ? (
          <div className="score-line-chart" aria-label="Assessment score progress">
            {scoreProgress.map((item) => (
              <div className="score-line-column" key={item.id}>
                <span className="score-line-value">{item.percentage}%</span>
                <div className="score-line-track"><span style={{ height: `${item.percentage}%` }} /></div>
                <small title={item.label}>{item.label}</small>
              </div>
            ))}
          </div>
        ) : <div className="empty-inline"><p>No assessment results yet.</p></div>}
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Progress by topic</h2></div></div>
        {topicProgress.length ? (
          <div className="topic-progress-list">
            {topicProgress.map((topic) => (
              <article className="topic-progress-card" key={topic.topic}>
                <strong>{topic.topic}</strong>
                <div className="topic-progress-bars">
                  {topic.attempts.map((attempt) => (
                    <div className="topic-progress-attempt" key={`${topic.topic}-${attempt.resultId}`} title={attempt.label}>
                      <div className="simple-bar-track"><span style={{ width: `${attempt.accuracy}%` }} /></div>
                      <small>{attempt.accuracy}%</small>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : <div className="empty-inline"><p>No topic progress found.</p></div>}
      </section>

      <section className="panel">
        <div className="section-title-row"><div><h2>Questions to review</h2></div></div>
        {missedQuestions.length ? (
          <ol className="missed-list">
            {missedQuestions.map((item, index) => (
              <li key={item.key}>
                <span className="missed-rank">0{index + 1}</span>
                <div><strong>{item.text}</strong><small>{item.testTitle} · {item.topic}</small></div>
                <span className="missed-count">{item.missRate}% missed</span>
              </li>
            ))}
          </ol>
        ) : <div className="empty-inline"><p>No missed questions.</p></div>}
      </section>
    </div>
  )
}

export default StudentAnalytics
