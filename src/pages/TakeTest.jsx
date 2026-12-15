import { useCallback, useEffect, useRef, useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { downloadStudyFile } from '../utils'

function TakeTest({ test, profile, navigate, refresh, setError }) {
  const [answers, setAnswers] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)
  const answersRef = useRef({})

  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  const submitTest = useCallback(async () => {
    if (!test || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setError('')

    const gradedAnswers = test.questions.map((question) => {
      const studentAnswer = (answersRef.current[question.id] || '').trim()
      const correctAnswer = (question.answer || '').trim()
      const correct = question.type === 'typed'
        ? Boolean(correctAnswer) && studentAnswer.toLowerCase().includes(correctAnswer.toLowerCase())
        : studentAnswer.toLowerCase() === correctAnswer.toLowerCase()
      return {
        questionId: question.id,
        question: question.text,
        type: question.type,
        tag: question.tag,
        studentAnswer,
        correctAnswer,
        correct,
      }
    })
    const score = gradedAnswers.filter((answer) => answer.correct).length
    const topicStats = {}
    gradedAnswers.forEach((answer) => {
      const tag = answer.tag || 'Untagged'
      if (!topicStats[tag]) topicStats[tag] = { correct: 0, total: 0 }
      topicStats[tag].total += 1
      if (answer.correct) topicStats[tag].correct += 1
    })
    Object.keys(topicStats).forEach((tag) => {
      topicStats[tag].accuracy = Math.round((topicStats[tag].correct / topicStats[tag].total) * 100)
    })
    const result = {
      studentId: profile.uid,
      studentName: profile.name,
      testId: test.id,
      testTitle: test.title,
      teacherId: test.teacherId,
      teacherName: test.teacherName || '',
      score,
      total: test.questions.length,
      percentage: test.questions.length ? Math.round((score / test.questions.length) * 100) : 0,
      topicStats,
      answers: gradedAnswers,
      submittedAt: new Date().toISOString(),
    }

    try {
      const resultId = `${profile.uid}_${test.id}_${Date.now()}`
      await setDoc(doc(db, 'results', resultId), result)
      await refresh()
      navigate(`/results/${resultId}`)
    } catch (submitError) {
      submittingRef.current = false
      setSubmitting(false)
      setError(submitError.message || 'Your answers could not be submitted.')
    }
  }, [navigate, profile, refresh, setError, test])

  if (!test) {
    return (
      <section className="panel empty-state">
        <h1>Test not found</h1>
        <button className="button button-outline" onClick={() => navigate('/student')}>Back to assessments</button>
      </section>
    )
  }

  return (
    <div className="content-column narrow-content">
      <div className="page-heading">
        <div>
          <button className="back-link" onClick={() => navigate('/student')}>← Back to assessments</button>
          <h1>{test.title}</h1>
          {test.description && <p className="muted">{test.description}</p>}
        </div>
      </div>
      {test.studyFile && (
        <section className="panel study-download">
          <div><strong>Study material</strong><small>{test.studyFile.name}</small></div>
          <button className="button button-outline button-small" onClick={() => downloadStudyFile(test.studyFile)}>Download study document</button>
        </section>
      )}
      {test.questions.map((question, index) => (
        <section className="panel take-question" key={question.id}>
          <div className="take-question-heading">
            <span className="question-count">Question {index + 1} of {test.questions.length}</span>
            <span className="topic-tag">{question.tag}</span>
          </div>
          <h2>{question.text}</h2>
          {question.type === 'mcq' ? (
            <div className="answer-options">
              {question.options.map((option, optionIndex) => (
                <label className={`answer-option ${answers[question.id] === option ? 'answer-selected' : ''}`} key={`${question.id}-${optionIndex}`}>
                  <input
                    type="radio"
                    name={`answer-${question.id}`}
                    value={option}
                    checked={answers[question.id] === option}
                    onChange={() => setAnswers({ ...answers, [question.id]: option })}
                  />
                  <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                  <span>{option}</span>
                </label>
              ))}
            </div>
          ) : (
            <label className="typed-answer">
              Your answer
              <textarea
                rows="4"
                value={answers[question.id] || ''}
                onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })}
              />
            </label>
          )}
        </section>
      ))}
      <div className="submit-bar">
        <button className="button button-primary" onClick={submitTest} disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit assessment'}
        </button>
      </div>
    </div>
  )
}

export default TakeTest