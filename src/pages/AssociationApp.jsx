/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import '../styles/App.css'
import Icon from '../components/Icon.jsx'
import { AssociationContext } from '../context/AssociationContext.jsx'
import { useAssociation } from '../hooks/useAssociation.js'
import { Member } from '../models/Member.js'
import {
  getAuthSession,
  isCloudConfigured,
  loadAssociationData,
  loadDemoAssociationData,
  requestPasswordReset,
  saveAssociationData,
  saveDemoAssociationData,
  signIn,
  signOut,
  signUp,
  subscribeToAssociationData,
  subscribeToAuthChanges,
  updatePassword,
} from '../services/associationService.js'
import { initials, makeId, money, shortDate } from '../utils/formatters.js'
const navItems = [
  { to: '/', label: 'Vue d’ensemble', icon: '⌂', end: true },
  { to: '/membres', label: 'Membres', icon: '♙' },
  { to: '/cotisations', label: 'Cotisations', icon: '▤' },
  { to: '/activites', label: 'Activités', icon: '▦' },
  { to: '/finances', label: 'Finances', icon: '◷' },
]


function AppShell() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(isCloudConfigured)
  const [authError, setAuthError] = useState('')
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    if (!isCloudConfigured) return undefined

    let active = true
    const unsubscribe = subscribeToAuthChanges((nextSession, event) => {
      if (active) {
        setAuthError('')
        if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
        else if (!nextSession) setPasswordRecovery(false)
        setSession(nextSession)
        setAuthLoading(false)
      }
    })

    getAuthSession()
      .then((currentSession) => { if (active) setSession(currentSession) })
      .catch((error) => { if (active) setAuthError(error.message) })
      .finally(() => { if (active) setAuthLoading(false) })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  if (!isCloudConfigured) return <AuthenticatedApp key="demo" user={null} />
  if (authLoading) return <div className="loading-screen"><div className="brand-mark">a.</div><span>Vérification de la connexion…</span></div>
  if (authError) return <div className="error-screen"><div className="brand-mark">a.</div><h1>Connexion impossible</h1><p>{authError}</p><button className="button button-primary" onClick={() => window.location.reload()}>Réessayer</button></div>
  if (passwordRecovery && session) return <PasswordUpdatePage onComplete={() => setPasswordRecovery(false)} />
  if (!session) return <AuthPage />

  return <AuthenticatedApp key={session.user.id} user={session.user} />
}

function AuthPage() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (mode === 'reset') {
        await requestPasswordReset(email)
        setMessage('Un lien de réinitialisation a été envoyé si cette adresse correspond à un compte.')
      } else if (mode === 'signup') {
        const { session } = await signUp(email, password)
        setMessage(session ? 'Compte créé.' : 'Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse.')
      } else {
        await signIn(email, password)
      }
    } catch (submitError) {
      setError(submitError.message || 'Une erreur est survenue. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Créer un compte' : mode === 'reset' ? 'Réinitialiser le mot de passe' : 'Connexion responsable'

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand auth-brand"><div className="brand-mark">a.</div><div className="brand-copy"><strong>asso<span>lia</span></strong><small>ESPACE ASSOCIATIF</small></div></div>
        <div className="eyebrow">GESTION ASSOCIATIVE</div>
        <h1>{title}</h1>
        <p className="auth-description">{mode === 'reset' ? 'Recevez un lien sécurisé pour choisir un nouveau mot de passe.' : 'Connectez-vous pour retrouver les données de votre association sur vos appareils.'}</p>
        <form onSubmit={submit}>
          <label className="form-field"><span>Adresse e-mail</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          {mode !== 'reset' && <label className="form-field"><span>Mot de passe</span><input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength="8" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
          {error && <div className="form-error" role="alert">{error}</div>}
          {message && <div className="auth-message" role="status">{message}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Veuillez patienter…' : mode === 'signup' ? 'Créer mon compte' : mode === 'reset' ? 'Envoyer le lien' : 'Se connecter'}</button>
        </form>
        <div className="auth-links">
          {mode === 'login' && <button type="button" onClick={() => { setMode('reset'); setError(''); setMessage('') }}>Mot de passe oublié ?</button>}
          {mode !== 'login' && <button type="button" onClick={() => { setMode('login'); setError(''); setMessage('') }}>Retour à la connexion</button>}
          {mode === 'login' && <button type="button" onClick={() => { setMode('signup'); setError(''); setMessage('') }}>Créer un compte responsable</button>}
        </div>
        {mode === 'signup' && <p className="auth-footnote">Chaque compte dispose de son propre espace associatif.</p>}
      </section>
    </main>
  )
}

function PasswordUpdatePage({ onComplete }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await updatePassword(password)
      onComplete()
    } catch (submitError) {
      setError(submitError.message || 'Impossible de modifier le mot de passe.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand auth-brand"><div className="brand-mark">a.</div><div className="brand-copy"><strong>asso<span>lia</span></strong><small>ESPACE ASSOCIATIF</small></div></div>
        <div className="eyebrow">SÉCURITÉ DU COMPTE</div>
        <h1>Nouveau mot de passe</h1>
        <p className="auth-description">Choisissez un mot de passe d’au moins 8 caractères.</p>
        <form onSubmit={submit}>
          <label className="form-field"><span>Nouveau mot de passe</span><input type="password" autoComplete="new-password" minLength="8" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'Veuillez patienter…' : 'Modifier le mot de passe'}</button>
        </form>
      </section>
    </main>
  )
}

function AuthenticatedApp({ user }) {
  const [data, setData] = useState({ members: [], dues: [], activities: [], transactions: [] })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [syncStatus, setSyncStatus] = useState('Synchronisé')
  const searchInputRef = useRef(null)
  const latestDataRef = useRef(data)
  const skipRemoteSaveRef = useRef(false)
  const location = useLocation()
  const navigate = useNavigate()

  const updateData = useCallback((updater) => {
    setData((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater
      latestDataRef.current = next
      return next
    })
  }, [])

  useEffect(() => {
    let active = true
    const loadData = user ? loadAssociationData(user.id) : loadDemoAssociationData()
    loadData
      .then((loadedData) => {
        if (active) {
          latestDataRef.current = loadedData
          setData(loadedData)
        }
      })
      .catch((error) => { if (active) setLoadError(error.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user])

  useEffect(() => {
    if (loading || loadError) return undefined
    if (skipRemoteSaveRef.current) {
      skipRemoteSaveRef.current = false
      return undefined
    }

    setSyncStatus(user ? 'Enregistrement…' : 'Enregistré sur cet appareil')
    const timer = window.setTimeout(() => {
      Promise.resolve()
        .then(() => user ? saveAssociationData(user.id, data) : saveDemoAssociationData(data))
        .then(() => setSyncStatus(user ? 'Synchronisé' : 'Enregistré sur cet appareil'))
        .catch((error) => {
          setSyncStatus('Erreur de sauvegarde')
          setToast(`Sauvegarde impossible : ${error.message}`)
        })
    }, user ? 400 : 0)
    return () => window.clearTimeout(timer)
  }, [data, loading, loadError, user])

  useEffect(() => {
    if (!user || loading) return undefined
    return subscribeToAssociationData(user.id, (remoteData) => {
      if (JSON.stringify(latestDataRef.current) !== JSON.stringify(remoteData)) {
        skipRemoteSaveRef.current = true
        latestDataRef.current = remoteData
        setData(remoteData)
      }
    }, (error) => {
      setSyncStatus('Synchronisation interrompue')
      setToast(`Synchronisation interrompue : ${error.message}`)
    })
  }, [loading, user])

  useEffect(() => {
    function focusSearch(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const activeLabel = navItems.find((item) => item.to === location.pathname)?.label || 'Vue d’ensemble'
  const membersById = useMemo(() => Object.fromEntries(data.members.map((member) => [member.id, member])), [data.members])
  const filteredMembers = useMemo(() => data.members.filter((member) => `${member.name} ${member.email} ${member.role}`.toLowerCase().includes(query.toLowerCase())), [data.members, query])
  const openForm = (type, item = null) => setModal({ type, item })

  function saveItem(type, values, item) {
    if (type === 'member' && Member.hasDuplicateEmail(data.members, values.email, item?.id)) {
      setToast('Cette adresse e-mail est déjà associée à un membre.')
      return false
    }
    const key = { member: 'members', due: 'dues', activity: 'activities', transaction: 'transactions' }[type]
    const record = { ...values, id: item?.id || makeId() }
    const savedRecord = type === 'member' ? new Member(record) : record
    updateData((current) => ({ ...current, [key]: item ? current[key].map((row) => row.id === item.id ? savedRecord : row) : [savedRecord, ...current[key]] }))
    setModal(null)
    setToast(item ? 'Modification enregistrée.' : 'Enregistrement ajouté avec succès.')
    return true
  }

  function removeItem(type, item) {
    const key = { member: 'members', due: 'dues', activity: 'activities', transaction: 'transactions' }[type]
    if (type === 'member' && data.dues.some((due) => due.memberId === item.id)) {
      setToast('Suppression impossible : ce membre est lié à des cotisations. Modifiez ou supprimez-les d’abord.')
      return
    }
    if (!window.confirm(`Supprimer « ${item.name || item.label || item.title} » ? Cette action est définitive.`)) return
    updateData((current) => ({ ...current, [key]: current[key].filter((row) => row.id !== item.id) }))
    setToast('Enregistrement supprimé.')
  }

  function exportRows(rows, filename, headers) {
    const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(';')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }))
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
    setToast('Export CSV téléchargé.')
  }

  const pageProps = { membersById, filteredMembers, query, setQuery, openForm, removeItem, exportRows, setToast }
  const associationValue = { data, setData: updateData, ...pageProps }

  async function handleSignOut() {
    try {
      await signOut()
    } catch (error) {
      setToast(`Déconnexion impossible : ${error.message}`)
    }
  }

  if (loading) return <div className="loading-screen"><div className="brand-mark">a.</div><span>Chargement de votre espace…</span></div>
  if (loadError) return <div className="error-screen"><div className="brand-mark">a.</div><h1>Impossible d’ouvrir l’espace</h1><p>{loadError}</p><button className="button button-primary" onClick={() => window.location.reload()}>Réessayer</button></div>

  return (
    <div className="app-shell">
      {mobileNav && <button className="nav-backdrop" aria-label="Fermer le menu" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark">a.</div><div className="brand-copy"><strong>asso<span>lia</span></strong><small>ESPACE ASSOCIATIF</small></div></div>
        <div className="workspace-label">ESPACE DE TRAVAIL</div>
        <div className="org-switcher"><div className="org-avatar">SC</div><div><strong>Solidarité & Co.</strong><small>Association active</small></div><span className="switch-chevron">⌄</span></div>
        <nav className="main-nav" aria-label="Navigation principale">
          <div className="nav-group-label">MENU PRINCIPAL</div>
          {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`} onClick={() => setMobileNav(false)}><span className="nav-icon">{item.icon}</span>{item.label}{item.to === '/cotisations' && data.dues.filter((due) => due.status === 'En attente').length > 0 && <span className="nav-count">{data.dues.filter((due) => due.status === 'En attente').length}</span>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon">?</div><strong>Besoin d’aide ?</strong><p>Notre équipe est là pour vous accompagner.</p><button onClick={() => setToast('Contactez-nous à bonjour@assolia.fr')}>Contacter le support <Icon name="arrow" /></button></div><div className="profile"><div className="profile-avatar">{user ? initials(user.email) : 'D'}</div><div className="profile-info"><strong>{user?.email || 'Mode démonstration'}</strong><small>{user ? syncStatus : 'Données locales'}</small></div><button className="profile-menu" aria-label={user ? 'Se déconnecter' : 'État du mode démonstration'} onClick={user ? handleSignOut : () => setToast('Les données de démonstration restent sur cet appareil.')}>{user ? '↪' : '···'}</button></div></div>
      </aside>
      <main className="main-content">
        <header className="topbar"><button className="mobile-menu" aria-label="Ouvrir le menu" onClick={() => setMobileNav(true)}><Icon name="menu" /></button><div className="breadcrumb">Espace association <span>/</span> <strong>{activeLabel}</strong></div><div className="topbar-actions"><label className="search-box"><Icon name="search" /><input ref={searchInputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un membre..." aria-label="Rechercher un membre" /><kbd>⌘ K</kbd></label><button className="icon-button notification-button" aria-label="Notifications" onClick={() => navigate('/cotisations')}><span className="notification-dot" />♧</button><div className="topbar-avatar">MT</div></div></header>
        {toast && <div role="status" className="toast"><span className="toast-check"><Icon name="check" /></span>{toast}<button aria-label="Fermer le message" onClick={() => setToast('')}><Icon name="close" /></button></div>}
        <AssociationContext.Provider value={associationValue}><div className="page-container">{!user && <div className="demo-notice" role="status"><strong>Mode démonstration</strong> — les données sont enregistrées uniquement sur cet appareil. <a href="https://github.com/tidibir1012-maker/gestion-associative#activer-les-comptes-et-la-synchronisation-en-ligne">Consultez le guide</a> pour activer la connexion et la synchronisation entre appareils.</div>}<Routes>
          <Route path="/" element={<Dashboard {...pageProps} />} />
          <Route path="/membres" element={<MembersPage {...pageProps} />} />
          <Route path="/cotisations" element={<DuesPage {...pageProps} />} />
          <Route path="/activites" element={<ActivitiesPage {...pageProps} />} />
          <Route path="/finances" element={<FinancePage {...pageProps} />} />
          <Route path="*" element={<Dashboard {...pageProps} />} />
        </Routes></div></AssociationContext.Provider>
      </main>
      {modal && <RecordModal modal={modal} data={data} membersById={membersById} onClose={() => setModal(null)} onSave={saveItem} />}
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action, children }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="heading-actions">{children}{action}</div></div>
}

function Button({ children, variant = 'primary', icon, onClick }) {
  return <button type="button" className={`button button-${variant}`} onClick={onClick}>{icon && <Icon name={icon} />}{children}</button>
}

function StatCard({ label, value, note, icon, tone, trend }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={icon} /></div><div className="stat-label">{label}</div><strong className="stat-value">{value}</strong><div className="stat-note">{trend && <span className="trend">{trend}</span>}{note}</div></article>
}

function Dashboard({ membersById, openForm, exportRows, setToast }) {
  const { data, setData } = useAssociation()
  const paid = data.dues.filter((due) => due.status === 'Payée').reduce((sum, due) => sum + Number(due.amount), 0)
  const outstanding = data.dues.filter((due) => due.status === 'En attente').reduce((sum, due) => sum + Number(due.amount), 0)
  const income = data.transactions.filter((item) => item.type === 'Recette').reduce((sum, item) => sum + Number(item.amount), 0)
  const expenses = data.transactions.filter((item) => item.type === 'Dépense').reduce((sum, item) => sum + Number(item.amount), 0)
  const upcoming = [...data.activities].filter((item) => item.status !== 'Terminée').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  const recent = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const monthLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
  const monthly = monthLabels.map((_, month) => data.transactions.filter((item) => new Date(`${item.date}T12:00:00`).getMonth() === month).reduce((sum, item) => {
    sum[item.type === 'Recette' ? 'income' : 'expenses'] += Number(item.amount)
    return sum
  }, { income: 0, expenses: 0 }))
  const peak = Math.max(...monthly.flatMap((amount) => [amount.income, amount.expenses]), 1)

  function markPaid(due) {
    setData((current) => ({ ...current, dues: current.dues.map((item) => item.id === due.id ? { ...item, status: 'Payée', paidDate: new Date().toISOString().slice(0, 10) } : item) }))
    setToast('Cotisation marquée comme payée.')
  }

  return <><PageHeading eyebrow="VENDREDI 4 DÉCEMBRE 2026" title="Bonjour, Mahamat 👋" description="Voici ce qui se passe dans votre association aujourd’hui."><Button variant="secondary" icon="download" onClick={() => exportRows(data.members.map((m) => [m.name, m.email, m.role, m.joinedAt]), 'membres-association.csv', ['Nom', 'E-mail', 'Rôle', 'Adhésion'])}>Exporter</Button><Button icon="plus" onClick={() => openForm('member')}>Nouveau membre</Button></PageHeading>
    <section className="stats-grid"><StatCard label="Membres actifs" value={data.members.length} note="membres inscrits" icon="users" tone="blue" trend="+12%" /><StatCard label="Cotisations reçues" value={money(paid)} note="sur l’exercice 2026" icon="wallet" tone="green" trend="+8,2%" /><StatCard label="À recouvrer" value={money(outstanding)} note={`${data.dues.filter((due) => due.status === 'En attente').length} cotisations en attente`} icon="activity" tone="orange" /><StatCard label="Solde de trésorerie" value={money(income - expenses)} note="recettes moins dépenses" icon="wallet" tone="purple" trend="+5,4%" /></section>
    <div className="dashboard-grid"><section className="panel chart-panel"><div className="panel-heading"><div><h2>Activité financière</h2><p>Suivi des recettes et dépenses en 2026</p></div><button className="select-button" onClick={() => setToast('Période affichée : année 2026')}>Cette année <span>⌄</span></button></div><div className="chart-summary"><strong>{money(income - expenses)}</strong><span className="chart-growth">↗ 12,8% <span>vs. exercice précédent</span></span></div><div className="chart-legend"><span><i className="legend-dot income-dot" /> Recettes</span><span><i className="legend-dot expense-dot" /> Dépenses</span></div><div className="bar-chart" aria-label="Graphique mensuel des recettes et dépenses">{monthly.map((amount, index) => <div className="bar-column" key={monthLabels[index]}><div className="bar-pair"><div className="bar income-bar" style={{ height: `${amount.income ? amount.income / peak * 100 : 0}%` }} title={`Recettes ${monthLabels[index]} : ${money(amount.income)}`} /><div className="bar expense-bar" style={{ height: `${amount.expenses ? amount.expenses / peak * 100 : 0}%` }} title={`Dépenses ${monthLabels[index]} : ${money(amount.expenses)}`} /></div><span>{monthLabels[index]}</span></div>)}</div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><h2>Prochaines activités</h2><p>Les rendez-vous à venir</p></div><NavLink className="text-link" to="/activites">Tout voir <Icon name="arrow" /></NavLink></div>{upcoming.length ? <div className="upcoming-list">{upcoming.map((item, index) => <div className="upcoming-item" key={item.id}><div className={`date-tile tile-${index}`}><strong>{new Date(`${item.date}T12:00:00`).getDate()}</strong><span>{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(`${item.date}T12:00:00`)).replace('.', '')}</span></div><div className="upcoming-info"><strong>{item.title}</strong><span><Icon name="calendar" /> {item.time} · {item.location}</span></div><span className={`tiny-dot dot-${index}`} /></div>)}</div> : <EmptyState title="Aucune activité planifiée" text="Ajoutez un événement pour le voir ici." />}</section></div>
    <section className="panel transactions-panel"><div className="panel-heading"><div><h2>Dernières transactions</h2><p>Les mouvements récents de votre association</p></div><NavLink className="text-link" to="/finances">Voir toutes les transactions <Icon name="arrow" /></NavLink></div><div className="table-scroll"><table><thead><tr><th>TRANSACTION</th><th>CATÉGORIE</th><th>DATE</th><th>STATUT</th><th className="align-right">MONTANT</th></tr></thead><tbody>{recent.map((item) => <tr key={item.id}><td><div className="table-primary"><div className={`transaction-symbol ${item.type === 'Recette' ? 'symbol-income' : 'symbol-expense'}`}>{item.type === 'Recette' ? '↙' : '↗'}</div><div><strong>{item.label}</strong><span>{item.reference}</span></div></div></td><td>{item.category}</td><td>{shortDate(item.date)}</td><td><span className={`status-badge ${item.type === 'Recette' ? 'status-paid' : 'status-neutral'}`}><i />{item.type === 'Recette' ? 'Encaissée' : 'Réglée'}</span></td><td className={`align-right amount ${item.type === 'Recette' ? 'amount-positive' : 'amount-negative'}`}>{item.type === 'Recette' ? '+' : '−'}{money(item.amount)}</td></tr>)}</tbody></table></div></section>
    <section className="panel dues-panel"><div className="panel-heading"><div><h2>Cotisations en attente</h2><p>Un petit rappel pour garder vos comptes à jour</p></div><NavLink className="text-link" to="/cotisations">Gérer les cotisations <Icon name="arrow" /></NavLink></div><div className="table-scroll"><table><thead><tr><th>MEMBRE</th><th>ÉCHÉANCE</th><th>MONTANT</th><th>STATUT</th><th className="align-right">ACTION</th></tr></thead><tbody>{data.dues.filter((due) => due.status === 'En attente').slice(0, 3).map((due) => <tr key={due.id}><td><div className="table-primary"><div className="member-avatar avatar-small">{initials(membersById[due.memberId]?.name)}</div><div><strong>{membersById[due.memberId]?.name || 'Membre supprimé'}</strong><span>Cotisation annuelle</span></div></div></td><td>{shortDate(due.dueDate)}</td><td className="amount">{money(due.amount)}</td><td><span className="status-badge status-pending"><i />En attente</span></td><td className="align-right"><button className="table-action" onClick={() => markPaid(due)}>Marquer payée</button></td></tr>)}</tbody></table></div></section>
  </>
}

function MembersPage({ openForm, removeItem, exportRows }) {
  const { data, filteredMembers, query } = useAssociation()
  return <><PageHeading eyebrow="VOTRE COMMUNAUTÉ" title="Les membres" description="Retrouvez et gérez les adhérents de votre association."><Button variant="secondary" icon="download" onClick={() => exportRows(filteredMembers.map((m) => [m.name, m.email, m.phone, m.role, m.joinedAt]), 'membres-association.csv', ['Nom', 'E-mail', 'Téléphone', 'Rôle', 'Adhésion'])}>Exporter la liste</Button><Button icon="plus" onClick={() => openForm('member')}>Ajouter un membre</Button></PageHeading><section className="panel list-panel"><div className="list-toolbar"><div><strong>{query ? filteredMembers.length : data.members.length} membres</strong><span> · Année 2026</span></div><span className="toolbar-filter">Tous les membres <span>⌄</span></span></div><div className="table-scroll"><table><thead><tr><th>MEMBRE</th><th>TÉLÉPHONE</th><th>RÔLE</th><th>DATE D’ADHÉSION</th><th>STATUT</th><th /></tr></thead><tbody>{filteredMembers.map((member, index) => <tr key={member.id}><td><div className="table-primary"><div className={`member-avatar avatar-${index % 5}`}>{member.initials}</div><div><strong>{member.name}</strong><span>{member.email}</span></div></div></td><td>{member.phone}</td><td>{member.role}</td><td>{shortDate(member.joinedAt)}</td><td><span className="status-badge status-paid"><i />Actif</span></td><td><RowActions onEdit={() => openForm('member', member)} onDelete={() => removeItem('member', member)} /></td></tr>)}</tbody></table>{filteredMembers.length === 0 && <EmptyState title="Aucun membre trouvé" text={query ? `Aucun résultat pour « ${query} ».` : 'Ajoutez votre premier membre.'} />}</div></section></>
}

function DuesPage({ membersById, openForm, removeItem, setToast, exportRows }) {
  const { data, setData } = useAssociation()
  const paidCount = data.dues.filter((item) => item.status === 'Payée').length
  const unpaid = data.dues.filter((item) => item.status === 'En attente').reduce((sum, item) => sum + Number(item.amount), 0)
  function togglePaid(item) {
    const next = item.status === 'Payée' ? 'En attente' : 'Payée'
    setData((current) => ({ ...current, dues: current.dues.map((due) => due.id === item.id ? { ...due, status: next, paidDate: next === 'Payée' ? new Date().toISOString().slice(0, 10) : '' } : due) }))
    setToast(next === 'Payée' ? 'Cotisation marquée comme payée.' : 'Cotisation remise en attente.')
  }
  return <><PageHeading eyebrow="SUIVI DES ADHÉSIONS" title="Cotisations" description="Suivez les paiements et identifiez les cotisations à relancer."><Button variant="secondary" icon="download" onClick={() => exportRows(data.dues.map((due) => [membersById[due.memberId]?.name, due.year, due.amount, due.dueDate, due.status]), 'cotisations.csv', ['Membre', 'Année', 'Montant', 'Échéance', 'Statut'])}>Exporter</Button><Button icon="plus" onClick={() => openForm('due')}>Nouvelle cotisation</Button></PageHeading><section className="stats-grid compact-stats"><StatCard label="Cotisations enregistrées" value={data.dues.length} note="pour l’exercice en cours" icon="wallet" tone="blue" /><StatCard label="À jour" value={paidCount} note="paiements reçus" icon="check" tone="green" /><StatCard label="Montant à recouvrer" value={money(unpaid)} note="cotisations en attente" icon="alert" tone="orange" /></section><section className="panel list-panel"><div className="list-toolbar"><div><strong>Toutes les cotisations</strong><span> · {data.dues.length} enregistrements</span></div><span className="toolbar-filter">Exercice 2026 <span>⌄</span></span></div><div className="table-scroll"><table><thead><tr><th>MEMBRE</th><th>EXERCICE</th><th>ÉCHÉANCE</th><th>MONTANT</th><th>STATUT</th><th className="align-right">ACTIONS</th></tr></thead><tbody>{data.dues.map((due, index) => <tr key={due.id}><td><div className="table-primary"><div className={`member-avatar avatar-${index % 5}`}>{initials(membersById[due.memberId]?.name)}</div><div><strong>{membersById[due.memberId]?.name || 'Membre supprimé'}</strong><span>Cotisation annuelle</span></div></div></td><td>{due.year}</td><td>{shortDate(due.dueDate)}</td><td className="amount">{money(due.amount)}</td><td><span className={`status-badge ${due.status === 'Payée' ? 'status-paid' : 'status-pending'}`}><i />{due.status}</span></td><td className="align-right row-actions-cell"><button className="table-action" onClick={() => togglePaid(due)}>{due.status === 'Payée' ? 'En attente' : 'Enregistrer'}</button><RowActions onEdit={() => openForm('due', due)} onDelete={() => removeItem('due', due)} /></td></tr>)}</tbody></table>{!data.dues.length && <EmptyState title="Aucune cotisation" text="Créez une cotisation pour commencer le suivi." />}</div></section></>
}

function ActivitiesPage({ openForm, removeItem, exportRows }) {
  const { data } = useAssociation()
  return <><PageHeading eyebrow="LA VIE DE L’ASSOCIATION" title="Activités" description="Planifiez vos événements et gardez votre équipe informée."><Button variant="secondary" icon="download" onClick={() => exportRows(data.activities.map((item) => [item.title, item.date, item.time, item.location, item.status]), 'activites.csv', ['Activité', 'Date', 'Heure', 'Lieu', 'Statut'])}>Exporter</Button><Button icon="plus" onClick={() => openForm('activity')}>Planifier une activité</Button></PageHeading><div className="activity-cards">{data.activities.map((item, index) => <article className="event-card" key={item.id}><div className={`event-cover cover-${index % 4}`}><div className="event-date"><strong>{new Date(`${item.date}T12:00:00`).getDate()}</strong><span>{new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date(`${item.date}T12:00:00`) )}</span></div><span className="event-category">{item.category}</span><div className="cover-decoration">{['✳', '◌', '✿', '✦'][index % 4]}</div></div><div className="event-content"><div className="event-title-row"><h2>{item.title}</h2><RowActions onEdit={() => openForm('activity', item)} onDelete={() => removeItem('activity', item)} /></div><p>{item.description}</p><div className="event-meta"><span><Icon name="calendar" />{shortDate(item.date)} · {item.time}</span><span>⌖ {item.location}</span></div><div className="event-footer"><span className={`status-badge ${item.status === 'Terminée' ? 'status-neutral' : 'status-paid'}`}><i />{item.status}</span><span>{item.attendees} participants attendus</span></div></div></article>)}{data.activities.length === 0 && <div className="panel"><EmptyState title="Aucune activité programmée" text="Planifiez un événement pour commencer." /></div>}</div></>
}

function FinancePage({ openForm, removeItem, exportRows }) {
  const { data } = useAssociation()
  const income = data.transactions.filter((item) => item.type === 'Recette').reduce((sum, item) => sum + Number(item.amount), 0)
  const expense = data.transactions.filter((item) => item.type === 'Dépense').reduce((sum, item) => sum + Number(item.amount), 0)
  return <><PageHeading eyebrow="TRANSPARENCE ET SUIVI" title="Finances" description="Visualisez les recettes, les dépenses et le solde de l’association."><Button variant="secondary" icon="download" onClick={() => exportRows(data.transactions.map((item) => [item.label, item.type, item.category, item.date, item.amount]), 'transactions.csv', ['Libellé', 'Type', 'Catégorie', 'Date', 'Montant'])}>Exporter le bilan</Button><Button icon="plus" onClick={() => openForm('transaction')}>Ajouter une opération</Button></PageHeading><section className="stats-grid compact-stats"><StatCard label="Total des recettes" value={money(income)} note="toutes les entrées" icon="wallet" tone="green" /><StatCard label="Total des dépenses" value={money(expense)} note="toutes les sorties" icon="activity" tone="orange" /><StatCard label="Solde net" value={money(income - expense)} note="recettes − dépenses" icon="activity" tone="purple" /></section><section className="panel list-panel"><div className="list-toolbar"><div><strong>Journal des opérations</strong><span> · {data.transactions.length} transactions</span></div><span className="toolbar-filter">Toutes les opérations <span>⌄</span></span></div><div className="table-scroll"><table><thead><tr><th>OPÉRATION</th><th>CATÉGORIE</th><th>DATE</th><th>TYPE</th><th className="align-right">MONTANT</th><th /></tr></thead><tbody>{data.transactions.map((item) => <tr key={item.id}><td><div className="table-primary"><div className={`transaction-symbol ${item.type === 'Recette' ? 'symbol-income' : 'symbol-expense'}`}>{item.type === 'Recette' ? '↙' : '↗'}</div><div><strong>{item.label}</strong><span>{item.reference}</span></div></div></td><td>{item.category}</td><td>{shortDate(item.date)}</td><td><span className={`status-badge ${item.type === 'Recette' ? 'status-paid' : 'status-neutral'}`}><i />{item.type}</span></td><td className={`align-right amount ${item.type === 'Recette' ? 'amount-positive' : 'amount-negative'}`}>{item.type === 'Recette' ? '+' : '−'}{money(item.amount)}</td><td><RowActions onEdit={() => openForm('transaction', item)} onDelete={() => removeItem('transaction', item)} /></td></tr>)}</tbody></table>{!data.transactions.length && <EmptyState title="Aucune opération enregistrée" text="Ajoutez une recette ou une dépense." />}</div></section></>
}

function RowActions({ onEdit, onDelete }) {
  return <div className="row-actions"><button title="Modifier" aria-label="Modifier" onClick={onEdit}><Icon name="edit" /></button><button title="Supprimer" aria-label="Supprimer" onClick={onDelete}><Icon name="trash" /></button></div>
}

function EmptyState({ title, text }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name="search" /></div><strong>{title}</strong><p>{text}</p></div>
}

const formConfig = {
  member: { title: 'membre', heading: 'un membre', fields: [{ name: 'name', label: 'Nom complet', required: true }, { name: 'email', label: 'Adresse e-mail', type: 'email', required: true }, { name: 'phone', label: 'Téléphone', required: true }, { name: 'role', label: 'Rôle', type: 'select', options: ['Adhérent', 'Bénévole', 'Trésorier', 'Secrétaire', 'Président'] }, { name: 'joinedAt', label: 'Date d’adhésion', type: 'date', required: true }] },
  due: { title: 'cotisation', heading: 'une cotisation', fields: [{ name: 'memberId', label: 'Membre', type: 'member', required: true }, { name: 'year', label: 'Exercice', type: 'number', required: true }, { name: 'amount', label: 'Montant (€)', type: 'number', required: true }, { name: 'dueDate', label: 'Date d’échéance', type: 'date', required: true }, { name: 'status', label: 'Statut', type: 'select', options: ['En attente', 'Payée'] }] },
  activity: { title: 'activité', heading: 'une activité', fields: [{ name: 'title', label: 'Nom de l’activité', required: true }, { name: 'category', label: 'Catégorie', required: true }, { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'time', label: 'Heure', type: 'time', required: true }, { name: 'location', label: 'Lieu', required: true }, { name: 'attendees', label: 'Participants attendus', type: 'number', required: true }, { name: 'status', label: 'Statut', type: 'select', options: ['À venir', 'En cours', 'Terminée'] }, { name: 'description', label: 'Description', type: 'textarea' }] },
  transaction: { title: 'opération', heading: 'une opération', fields: [{ name: 'label', label: 'Libellé', required: true }, { name: 'type', label: 'Type', type: 'select', options: ['Recette', 'Dépense'] }, { name: 'category', label: 'Catégorie', required: true }, { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'amount', label: 'Montant (€)', type: 'number', required: true }, { name: 'reference', label: 'Référence' }] },
}

function RecordModal({ modal, data, membersById, onClose, onSave }) {
  const config = formConfig[modal.type]
  const [error, setError] = useState('')
  const [values, setValues] = useState(() => {
    const defaults = modal.type === 'member' ? { role: 'Adhérent', joinedAt: new Date().toISOString().slice(0, 10) } : modal.type === 'due' ? { year: 2026, amount: 25, status: 'En attente', dueDate: '2026-12-31', memberId: data.members[0]?.id || '' } : modal.type === 'activity' ? { status: 'À venir', attendees: 10, time: '10:00', date: '2026-12-15' } : { type: 'Recette', date: new Date().toISOString().slice(0, 10), category: 'Autre', amount: '' }
    return { ...defaults, ...modal.item }
  })

  function submit(event) {
    event.preventDefault()
    if (modal.type === 'due' && !membersById[values.memberId]) {
      setError('Sélectionnez un membre existant pour cette cotisation.')
      return
    }
    if (modal.type === 'due' && !modal.item && data.dues.some((due) => due.memberId === values.memberId && due.year === Number(values.year))) {
      setError('Une cotisation existe déjà pour ce membre et cet exercice.')
      return
    }
    if (['amount', 'attendees', 'year'].some((key) => key in values) && Number(values.amount ?? values.attendees ?? values.year) < 0) {
      setError('Les valeurs numériques doivent être positives.')
      return
    }
    if (onSave(modal.type, { ...values, ...(values.year ? { year: Number(values.year) } : {}), ...(values.amount !== undefined ? { amount: Number(values.amount) } : {}), ...(values.attendees !== undefined ? { attendees: Number(values.attendees) } : {}) }, modal.item)) setError('')
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-heading"><div className="modal-heading"><div><div className="eyebrow">{modal.item ? 'MODIFICATION' : 'NOUVEL ENREGISTREMENT'}</div><h2 id="modal-heading">{modal.item ? 'Modifier' : 'Ajouter'} {config.heading}</h2></div><button className="modal-close" aria-label="Fermer" onClick={onClose}><Icon name="close" /></button></div><form onSubmit={submit}><div className="form-grid">{config.fields.map((field) => <label className={`form-field ${field.type === 'textarea' ? 'field-full' : ''}`} key={field.name}><span>{field.label}{field.required && <i> *</i>}</span>{field.type === 'select' ? <select required={field.required} value={values[field.name] ?? field.options[0]} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}>{field.options.map((option) => <option key={option}>{option}</option>)}</select> : field.type === 'member' ? <select required value={values.memberId} onChange={(event) => setValues((current) => ({ ...current, memberId: event.target.value }))}>{data.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select> : field.type === 'textarea' ? <textarea rows="3" value={values[field.name] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} /> : <input type={field.type || 'text'} required={field.required} min={field.type === 'number' ? '0' : undefined} step={field.name === 'amount' ? '0.01' : undefined} value={values[field.name] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />}</label>)}</div>{error && <div className="form-error" role="alert"><Icon name="alert" />{error}</div>}<div className="modal-footer"><span><i>*</i> Champs obligatoires</span><div><Button variant="secondary" onClick={onClose}>Annuler</Button><button className="button button-primary" type="submit">{modal.item ? 'Enregistrer' : 'Ajouter'}</button></div></div></form></section></div>
}

export default function App() {
  return <HashRouter><AppShell /></HashRouter>
}
