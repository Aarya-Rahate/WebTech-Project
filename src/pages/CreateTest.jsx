import { useState } from 'react'
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'

const suggestedTopics = ['Java', 'SQL', 'Data Structures', 'Python', 'HTML/CSS']
const emptyQuestion = () => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  type: 'mcq',
  text: '',
  options: ['', '', '', ''],
  answer: '',
  tag: '',
})

function CreateTest({ tests, profile, navigate, refresh, setError }) {
  const editId = new URLSearchParams(window.location.search).get('edit')
  const existingTest = tests.find((test) => test.id === editId && test.teacherId === profile.uid)
  const [title, setTitle] = useState(existingTest?.title || '')
  const [description, setDescription] = useState(existingTest?.description || '')
  const [questions, setQuestions] = useState(existingTest?.questions?.length ? existingTest.questions : [emptyQuestion()])
  const [studyFile, setStudyFile] = useState(existingTest?.studyFile || null)
  const [busy, setBusy] = useState(false)

  const updateQuestion = (questionId, key, value, optionIndex) => {
    setQuestions((current) => current.map((question) => {
      if (question.id !== questionId) return question
      if (key === 'option') {
        const options = [...question.options]
        const answer = question.answer === options[optionIndex] ? value : question.answer
        options[optionIndex] = value
        return { ...question, options, answer }
      }
      return { ...question, [key]: value }
    }))
  }

  const handleFile = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 750 * 1024) {
      setError('Study documents must be 750 KB or smaller.')
      event.target.value = ''
      return
    } 

    const reader = new FileReader()
    reader.onload = () => {
      setStudyFile({
        name: file.name,
        type: file.type || 'application/octet-stream',
        data: reader.result,
      })
      setError('')
    }
    reader.onerror = () => setError('The selected study document could not be read.')
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (questions.some((question) => (
      !question.text.trim() ||
      !question.tag.trim() ||
      !question.answer.trim() ||
      (question.type === 'mcq' && question.options.some((option) => !option.trim()))
    ))) {
      setError('Complete each question, topic tag, correct answer, and all four MCQ options.')
      return
    }

    setBusy(true)
    setError('')
    const testData = {
      title: title.trim(),
      description: description.trim(),
      questions: questions.map((question) => ({
        ...question,
        text: question.text.trim(),
        tag: question.tag.trim(),
        answer: question.answer.trim(),
        options: question.type === 'mcq' ? question.options.map((option) => option.trim()) : [],
      })),
      studyFile,
      teacherId: profile.uid,
      teacherName: profile.name,
      updatedAt: new Date().toISOString(),
    }

    try {
      if (editId && existingTest) {
        await updateDoc(doc(db, 'tests', editId), testData)
      } else {
        await addDoc(collection(db, 'tests'), {
          ...testData,
          createdAt: new Date().toISOString(),
        })
      }
      await refresh()
      navigate('/teacher')
    } catch (saveError) {
      setError(saveError.message || 'The test could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  if (editId && !existingTest) {
    return (
      <section className="panel empty-state">
        <h1>Test not found</h1>
        <button className="button button-outline" onClick={() => navigate('/teacher')}>
          Back to tests
        </button>
      </section>
    )
  }

  return (
    <div className="content-column">
      <div className="page-heading">
        <div>
          <h1>{editId ? 'Edit test' : 'Create a test'}</h1>
        </div>
        <button className="button button-outline" onClick={() => navigate('/teacher')}>
          Cancel
        </button>
      </div>
      <form className="form-stack" onSubmit={handleSave}>
        <section className="panel form-panel">
          <h2>Test details</h2>
          <div className="form-grid">
            <label>
              Test title
              <input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength="100" />
            </label>
            <label className="span-all">
              Description
              <textarea
                rows="3"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
          </div>
          <div className="file-control">
            <label>
              Study document <span className="label-optional">(optional, max 750 KB)</span>
              <input type="file" accept=".pdf,.doc,.docx,.txt,.rtf,.odt,.ppt,.pptx" onChange={handleFile} />
            </label>
            {studyFile && (
              <div className="attached-file">
                <span>{studyFile.name}</span>
                <button type="button" className="text-button danger-text" onClick={() => setStudyFile(null)}>
                  Remove document
                </button>
              </div>
            )}
          </div>
        </section>

        <datalist id="topic-suggestions">
          {suggestedTopics.map((topic) => <option key={topic} value={topic} />)}
        </datalist>
        <div className="section-title-row">
          <div>
            <h2>Questions</h2>
          </div>
          <button type="button" className="button button-outline" onClick={() => setQuestions([...questions, emptyQuestion()])}>
            + Add question
          </button>
        </div>
        {questions.map((question, questionIndex) => (
          <section className="panel question-editor" key={question.id}>
            <div className="question-editor-heading">
              <h3>Question {questionIndex + 1}</h3>
              {questions.length > 1 && (
                <button
                  type="button"
                  className="text-button danger-text"
                  onClick={() => setQuestions(questions.filter((item) => item.id !== question.id))}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="form-grid">
              <label>
                Question type
                <select
                  value={question.type}
                  onChange={(event) => updateQuestion(question.id, 'type', event.target.value)}
                >
                  <option value="mcq">Multiple choice</option>
                  <option value="typed">Open-ended (typed)</option>
                </select>
              </label>
              <label>
                Topic tag
                <input
                  list="topic-suggestions"
                  value={question.tag}
                  onChange={(event) => updateQuestion(question.id, 'tag', event.target.value)}
                  required
                />
              </label>
              <label className="span-all">
                Question
                <textarea
                  rows="2"
                  value={question.text}
                  onChange={(event) => updateQuestion(question.id, 'text', event.target.value)}
                  required
                />
              </label>
              {question.type === 'mcq' ? (
                <div className="span-all">
                  <span className="field-label">Correct answer</span>
                  <div className="option-editor-list">
                    {question.options.map((option, optionIndex) => (
                      <label className="option-editor" key={optionIndex}>
                        <input
                          type="radio"
                          name={`correct-${question.id}`}
                          checked={question.answer === option && option !== ''}
                          onChange={() => updateQuestion(question.id, 'answer', option)}
                        />
                        <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                        <input
                          type="text"
                          value={option}
                          onChange={(event) => updateQuestion(question.id, 'option', event.target.value, optionIndex)}
                          aria-label={`Option ${optionIndex + 1}`}
                          required
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <label className="span-all">
                  Expected answer / keyword
                  <input
                    value={question.answer}
                    onChange={(event) => updateQuestion(question.id, 'answer', event.target.value)}
                    required
                  />
                </label>
              )}
            </div>
          </section>
        ))}
        <div className="form-actions">
          <button type="button" className="button button-outline" onClick={() => navigate('/teacher')}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? 'Saving…' : editId ? 'Save changes' : 'Publish test'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateTest