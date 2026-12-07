import { Member } from '../models/Member.js'

const STORAGE_KEY = 'gestion-associative-data'

function normalizeData(data) {
  return { ...data, members: data.members.map((member) => new Member(member)) }
}

export async function loadAssociationData() {
  const saved = localStorage.getItem(STORAGE_KEY)
  try {
    const response = await fetch('/data/seed.json')
    if (!response.ok) throw new Error(`Chargement des données impossible (${response.status}).`)
    const seed = await response.json()
    return normalizeData(saved ? { ...seed, ...JSON.parse(saved) } : seed)
  } catch (error) {
    if (saved) {
      try {
        return normalizeData(JSON.parse(saved))
      } catch {
        throw new Error('Les données locales sont illisibles. Rechargez la page ou effacez le stockage local.')
      }
    }
    throw error instanceof Error ? error : new Error('Impossible de charger les données de démonstration.')
  }
}

export function saveAssociationData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}
