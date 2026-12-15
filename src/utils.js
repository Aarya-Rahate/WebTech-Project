export function downloadStudyFile(file) {
  if (!file?.data) return

  const [header, base64] = file.data.split(',')
  const mimeType = file.type || header.match(/data:(.*?);base64/)?.[1] || 'application/octet-stream'
  const binary = window.atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  const blob = new Blob([bytes], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name || 'study-material'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function formatDate(value) {
  if (!value) return '—'
  const date = value.toDate ? value.toDate() : new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export async function fetchTopicExplanation(topic, signal) {
  if (!topic?.trim()) return null

  const response = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic.trim())}`,
    { signal },
  )
  if (!response.ok) return null

  const data = await response.json()
  return {
    title: data.title,
    extract: data.extract,
    url: data.content_urls?.desktop?.page || '',
  }
}

export function getTopicMastery(results) {
  const topics = {}

  results.forEach((result) => {
    ;(result.answers || []).forEach((answer) => {
      const tag = answer.tag || 'Untagged'
      if (!topics[tag]) topics[tag] = { tag, correct: 0, total: 0 }
      topics[tag].total += 1
      if (answer.correct) topics[tag].correct += 1
    })
  })

  return Object.values(topics).map((topic) => ({
    ...topic,
    accuracy: topic.total ? Math.round((topic.correct / topic.total) * 100) : 0,
  })).sort((a, b) => b.accuracy - a.accuracy)
}

export function getStudentTopicAnalytics(results) {
  const groups = {}

  results.forEach((result) => {
    ;(result.answers || []).forEach((answer) => {
      const key = `${result.studentId}:${answer.tag || 'Untagged'}`
      if (!groups[key]) {
        groups[key] = {
          key,
          studentId: result.studentId,
          studentName: result.studentName || 'Student',
          topic: answer.tag || 'Untagged',
          correct: 0,
          total: 0,
        }
      }
      groups[key].total += 1
      if (answer.correct) groups[key].correct += 1
    })
  })

  return Object.values(groups).map((row) => ({
    ...row,
    accuracy: row.total ? Math.round((row.correct / row.total) * 100) : 0,
  })).sort((a, b) => b.accuracy - a.accuracy)
}

export function getMissedQuestions(results, limit = 5) {
  const questions = {}

  results.forEach((result) => {
    ;(result.answers || []).forEach((answer) => {
      const key = `${result.testId}:${answer.questionId}`
      if (!questions[key]) {
        questions[key] = {
          key,
          text: answer.question,
          topic: answer.tag || 'Untagged',
          testTitle: result.testTitle || 'Assessment',
          missed: 0,
          total: 0,
        }
      }
      questions[key].total += 1
      if (!answer.correct) questions[key].missed += 1
    })
  })

  return Object.values(questions).map((question) => ({
    ...question,
    missRate: question.total ? Math.round((question.missed / question.total) * 100) : 0,
  })).filter((question) => question.missed > 0)
    .sort((a, b) => b.missRate - a.missRate || b.missed - a.missed)
    .slice(0, limit)
}

export function getTestAnalytics(results) {
  const tests = {}

  results.forEach((result) => {
    if (!tests[result.testId]) {
      tests[result.testId] = {
        testId: result.testId,
        testTitle: result.testTitle || 'Assessment',
        totalPercentage: 0,
        attempts: 0,
      }
    }
    tests[result.testId].attempts += 1
    tests[result.testId].totalPercentage += Number(result.percentage) || 0
  })

  return Object.values(tests).map((test) => ({
    ...test,
    average: test.attempts ? Math.round(test.totalPercentage / test.attempts) : 0,
  })).sort((a, b) => a.average - b.average)
}

export function getScoreProgress(results) {
  return [...results].sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt))
    .map((result) => ({
      id: result.id,
      label: result.testTitle || 'Assessment',
      date: result.submittedAt,
      percentage: Number(result.percentage) || 0,
    }))
}

export function getTopicProgress(results) {
  const progress = {}

  ;[...results].sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt)).forEach((result) => {
    ;(result.answers || []).forEach((answer) => {
      const topic = answer.tag || 'Untagged'
      if (!progress[topic]) progress[topic] = []
      const attempt = progress[topic].find((item) => item.resultId === result.id)
      if (!attempt) {
        progress[topic].push({
          resultId: result.id,
          label: result.testTitle || 'Assessment',
          date: result.submittedAt,
          correct: 0,
          total: 0,
        })
        const current = progress[topic][progress[topic].length - 1]
        current.total += 1
        if (answer.correct) current.correct += 1
      } else {
        attempt.total += 1
        if (answer.correct) attempt.correct += 1
      }
    })
  })

  return Object.entries(progress).map(([topic, attempts]) => ({
    topic,
    attempts: attempts.map((attempt) => ({
      ...attempt,
      accuracy: attempt.total ? Math.round((attempt.correct / attempt.total) * 100) : 0,
    })),
  })).sort((a, b) => a.topic.localeCompare(b.topic))
}
