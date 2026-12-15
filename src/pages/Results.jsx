import { useState } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { downloadStudyFile, formatDate } from '../utils'

function Results({ result, test, isTeacher, refresh, setError }) {
  const [comments, setComments] = useState({})
  const [savingComment, setSavingComment] = useState('')

  if (!result) {
    return (
      <section className="panel empty-state">
        <h1>Result not found</h1>
      </section>
    )
  }

  const weakTopics = Object.entries(result.topicStats || {}).filter(([, stats]) => stats.accuracy < 50)
  const needsRevision = Boolean(weakTopics.length)

  const saveAnswerComment = async (questionId) => {
    const comment = (comments[questionId] ?? '').trim()
    setSavingComment(questionId)
    setError('')
    try {
      const updatedAnswers = (result.answers || []).map((answer) => (
        answer.questionId === questionId
          ? { ...answer, teacherComment: comment }
          : answer
      ))
      await updateDoc(doc(db, 'results', result.id), { answers: updatedAnswers })
      await refresh()
    } catch (commentError) {
      setError(commentError.message || 'The answer comment could not be saved.')
    } finally {
      setSavingComment('')
    }
  }

  return (
    <div className="content-column narrow-content">
      <section className={`result-hero panel ${needsRevision ? 'result-hero-review' : ''}`}>
        <div className="result-title">
          <div>
            <h1>{result.testTitle}</h1>
            <p className="muted">{isTeacher ? result.studentName : 'Submitted'} · {formatDate(result.submittedAt)}</p>
          </div>
          <span className={`result-score ${needsRevision ? 'score-review' : ''}`}>{result.percentage}%</span>
        </div>
        <div className="result-overview">
          <div><strong>{result.score}<small>/{result.total}</small></strong><span>Questions correct</span></div>
          <div><strong>{Object.keys(result.topicStats || {}).length}</strong><span>Topics assessed</span></div>
          <div><strong>{weakTopics.length}</strong><span>Topics to revise</span></div>
        </div>
      </section>

      <section className="panel">
        <div className="section-title-row">
          <div>
            <h2>Topic breakdown</h2>
          </div>
        </div>
        <div className="result-topic-list">
          {Object.entries(result.topicStats || {}).map(([tag, stats]) => {
            const weak = stats.accuracy < 50
            return (
              <article className="result-topic-row" key={tag}>
                <div><strong>{tag}</strong><small>{stats.correct} of {stats.total} correct</small></div>
                <div className="mastery-progress"><span className={weak ? 'progress-weak' : ''} style={{ width: `${stats.accuracy}%` }} /></div>
                <strong className={weak ? 'text-danger' : 'text-success'}>{stats.accuracy}%</strong>
                <span className={`status-badge ${weak ? 'status-weak' : 'status-good'}`}>{weak ? 'Needs revision' : 'On track'}</span>
              </article>
            )
          })}
        </div>
        {needsRevision && test?.studyFile && (
          <div className="revision-resource">
            <div>
              <strong>{test.studyFile.name}</strong>
            </div>
            <button className="button button-primary button-small" onClick={() => downloadStudyFile(test.studyFile)}>
              Download study notes
            </button>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section-title-row">
          <div>
            <h2>Question breakdown</h2>
          </div>
        </div>
        <div className="result-answer-list">
          {(result.answers || []).map((answer, index) => (
            <article className={`result-answer ${answer.correct ? 'result-answer-correct' : 'result-answer-wrong'}`} key={answer.questionId}>
              <div className="result-answer-top">
                <span className="question-count">Question {index + 1}</span>
                <span className="topic-tag">{answer.tag}</span>
                <span className={`status-badge ${answer.correct ? 'status-good' : 'status-weak'}`}>{answer.correct ? 'Correct' : 'Review'}</span>
              </div>
              <h3>{answer.question}</h3>
              <div className="answer-comparison">
                <div><span>Your answer</span><p>{answer.studentAnswer || <em>No answer submitted</em>}</p></div>
                <div><span>Expected answer</span><p>{answer.correctAnswer}</p></div>
              </div>
              {isTeacher && (
                <div className="teacher-comment-box">
                  <label>
                    Teacher comment
                    <textarea
                      rows="2"
                      value={comments[answer.questionId] ?? answer.teacherComment ?? ''}
                      onChange={(event) => setComments({
                        ...comments,
                        [answer.questionId]: event.target.value,
                      })}
                    />
                  </label>
                  <button
                    className="button button-outline button-small"
                    onClick={() => saveAnswerComment(answer.questionId)}
                    disabled={savingComment === answer.questionId}
                  >
                    {savingComment === answer.questionId ? 'Saving…' : 'Save comment'}
                  </button>
                </div>
              )}
              {!isTeacher && answer.teacherComment && (
                <div className="teacher-comment-view">
                  <span>Teacher comment</span>
                  <p>{answer.teacherComment}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Results