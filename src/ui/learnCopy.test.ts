import { describe, expect, it } from 'vitest'
import { LEARN_GAMES, LESSONS, type LessonStep } from '../domain/learn'
import { LANGUAGES } from './language'
import { learnCopy } from './learnCopy'

describe('learnCopy', () => {
  it('has every lesson, step, row and choice in every language', () => {
    for (const language of LANGUAGES) {
      const t = learnCopy[language]
      for (const game of LEARN_GAMES) {
        for (const lesson of LESSONS[game] as { id: string; steps: LessonStep<unknown>[] }[]) {
          const copy = t.lessons[game][lesson.id]
          expect(copy?.title, `${language} ${game}/${lesson.id}`).toBeTruthy()
          for (const step of lesson.steps) {
            expect(copy.steps[step.id]?.text, `${language} ${game}/${lesson.id}/${step.id}`).toBeTruthy()
            if (step.choices.length > 0) expect(copy.steps[step.id].why, `${language} ${step.id} why`).toBeTruthy()
            for (const row of step.rows) expect(t.rows[row.id], `${language} row ${row.id}`).toBeTruthy()
            for (const choice of step.choices) {
              if (!choice.cards && !choice.label) expect(t.choices[choice.id], `${language} choice ${choice.id}`).toBeTruthy()
            }
          }
        }
      }
    }
  })
})
