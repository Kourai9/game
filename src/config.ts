import raw from '../solo-sprint-config.json'

export type Question = { id: string; q: string; a: string; subcategory?: string }
export type Genre = { key: string; label: string; color: string; subcategories?: string[] }
export type Player = { name: string; score: number }

export const config = raw
export const genres: Genre[] = raw.genres
export const questionBank = raw.questionBank as Record<string, Question[]>

export const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Standard competition ranking: ties share a rank (1, 2, 2, 4). */
export function rank(players: Player[]) {
  const sorted = [...players].sort((a, b) => b.score - a.score)
  return sorted.map((p, i) => ({
    ...p,
    place: sorted.findIndex((s) => s.score === p.score) + 1,
    order: i,
  }))
}

export type Mode = 'trivia' | 'impostor'
export type SecretWord = { word: string; hint: string }
export const impostor = raw.impostor
export type WordCategory = { key: string; label: string; words: SecretWord[] }
export const wordCategories: WordCategory[] = raw.impostor.categories
/** Any number of impostors from 1 up to one less than the player count. */
export const maxImpostors = (players: number) => Math.max(raw.impostor.impostors.min, players - 1)
