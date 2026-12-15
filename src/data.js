import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from './firebase'

export async function loadDashboardData(profile) {
  if (!profile) return { tests: [], results: [], people: [] }

  const resultQuery = query(
    collection(db, 'results'),
    where(profile.role === 'teacher' ? 'teacherId' : 'studentId', '==', profile.uid),
  )
  const peopleRole = profile.role === 'teacher' ? 'student' : 'teacher'
  const peopleQuery = query(collection(db, 'users'), where('role', '==', peopleRole))

  const [testsSnapshot, resultsSnapshot, peopleSnapshot] = await Promise.all([
    getDocs(collection(db, 'tests')),
    getDocs(resultQuery),
    getDocs(peopleQuery),
  ])

  const allTests = testsSnapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
  const tests = profile.role === 'teacher'
    ? allTests.filter((test) => test.teacherId === profile.uid)
    : allTests

  return {
    tests,
    results: resultsSnapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
    people: peopleSnapshot.docs.map((item) => ({ uid: item.id, ...item.data() })),
  }
}
