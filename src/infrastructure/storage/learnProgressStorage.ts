// Recuerda en este dispositivo qué lecciones del modo «Aprender» se han completado (también para invitados).
import { readLearnProgress, type LessonKey } from '../../domain/learn'

const STORAGE_KEY = 'card-games:learn-progress'

export function loadLearnProgress(): LessonKey[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved ? readLearnProgress(JSON.parse(saved)) : []
  } catch {
    return []
  }
}

export function saveLearnProgress(progress: LessonKey[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}
