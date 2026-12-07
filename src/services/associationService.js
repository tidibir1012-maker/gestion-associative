import { createClient } from '@supabase/supabase-js'
import { Member } from '../models/Member.js'

const STORAGE_KEY = 'gestion-associative-data'
const EMPTY_DATA = { members: [], dues: [], activities: [], transactions: [] }
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isCloudConfigured = Boolean(supabaseUrl && supabaseKey)

const supabase = isCloudConfigured ? createClient(supabaseUrl, supabaseKey) : null

function getSupabase() {
  if (!supabase) throw new Error('La connexion en ligne n’est pas configurée.')
  return supabase
}

function normalizeData(data) {
  return {
    members: (data.members || []).map((member) => new Member(member)),
    dues: data.dues || [],
    activities: data.activities || [],
    transactions: data.transactions || [],
  }
}

export async function getAuthSession() {
  const { data, error } = await getSupabase().auth.getSession()
  if (error) throw error
  return data.session
}

export function subscribeToAuthChanges(callback) {
  const { data } = getSupabase().auth.onAuthStateChange((event, session) => callback(session, event))
  return () => data.subscription.unsubscribe()
}

export async function signIn(email, password) {
  const { error } = await getSupabase().auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signUp(email, password) {
  const { data, error } = await getSupabase().auth.signUp({ email, password })
  if (error) throw error
  return data
}

export async function requestPasswordReset(email) {
  const redirectTo = `${window.location.origin}${window.location.pathname}#/`
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, { redirectTo })
  if (error) throw error
}

export async function updatePassword(password) {
  const { error } = await getSupabase().auth.updateUser({ password })
  if (error) throw error
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut()
  if (error) throw error
}

export async function loadAssociationData(userId) {
  const client = getSupabase()
  const { data, error } = await client
    .from('association_data')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error

  if (data) return normalizeData(data.data)

  const emptyData = normalizeData(EMPTY_DATA)
  await saveAssociationData(userId, emptyData)
  return emptyData
}

export async function saveAssociationData(userId, data) {
  const { error } = await getSupabase()
    .from('association_data')
    .upsert(
      { user_id: userId, data, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    )
  if (error) throw error
}

export function subscribeToAssociationData(userId, onData, onError) {
  const client = getSupabase()
  const channel = client
    .channel(`association-data-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'association_data', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (payload.new?.data) onData(normalizeData(payload.new.data))
      },
    )
    .subscribe((status, error) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onError(error || new Error('La synchronisation en temps réel a été interrompue.'))
      }
    })

  return () => client.removeChannel(channel)
}

export async function loadDemoAssociationData() {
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

export function saveDemoAssociationData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}
