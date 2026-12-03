import React, { useEffect, useMemo, useState } from 'react';
import {
  Album, ArrowDownRight, ArrowUpRight, BookHeart, Camera, Check, CheckCircle2,
  ChevronRight, Clock3, Flower2, Gift, House, ImagePlus,
  Leaf, LogOut, PawPrint, Pencil, Plus, Send, Settings, Sparkles, Sprout, Target,
  Trash2, X
} from 'lucide-react';
import { api, assetUrl, getToken } from './api';

const NAV = [
  ['home', 'Home', House], ['tasks', 'Tasks', CheckCircle2], ['journal', 'Journal', BookHeart],
  ['album', 'Album', Album], ['habits', 'Habits', Sprout], ['goals', 'Goals', Target],
  ['rewards', 'Treasures', Gift], ['settings', 'Settings', Settings],
];
const ROLE_LABEL = { OWNER: 'Owner', PUPPY: 'Puppy', KITTEN: 'Kitten' };
const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'today';
const THEMES = [
  { id: 'green', label: 'Green', color: '#aeb58a', soft: '#e8ecdd' },
  { id: 'blue', label: 'Blue', color: '#a8bfd0', soft: '#e3edf3' },
  { id: 'pink', label: 'Pink', color: '#d8b2b7', soft: '#f3e7e9' },
  { id: 'purple', label: 'Purple', color: '#bcb0cf', soft: '#eee9f4' },
  { id: 'yellow', label: 'Yellow', color: '#d9cb91', soft: '#f4f0dd' },
];
const HOME_BACKGROUND_DEFAULTS = {
  // Green deliberately keeps the exact forest image already used by the current banner.
  green: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1500&q=85',
  blue: '/home-backgrounds/blue.webp',
  pink: '/home-backgrounds/pink.webp',
  purple: '/home-backgrounds/purple.webp',
  yellow: '/home-backgrounds/yellow.webp',
};
function homeBackgroundSource(space, theme) {
  if (space?.home_background_url) return assetUrl(space.home_background_url);
  return HOME_BACKGROUND_DEFAULTS[theme] || HOME_BACKGROUND_DEFAULTS.green;
}
const pointName = (space) => space?.points_name || 'Good Boy Points';
const pointSingular = (space) => space?.points_singular || 'Good Boy Point';
const pointPlural = (space) => space?.points_plural || 'Good Boy Points';
const pointUnit = (space, amount) => Math.abs(Number(amount)) === 1 ? pointSingular(space) : pointPlural(space);
function CoinIcon({ theme = 'green', size = 24, className = '' }) {
  const safeTheme = THEMES.some((item) => item.id === theme) ? theme : 'green';
  return <img className={`coin-icon ${className}`} src={`/coins/${safeTheme}.webp`} width={size} height={size} alt="" aria-hidden="true" />;
}

function BrandMark({ small = false, theme = 'green' }) {
  const safeTheme = THEMES.some((item) => item.id === theme) ? theme : 'green';
  return <img className={`brand-mark ${small ? 'brand-mark-small' : ''}`} src={`/coins/${safeTheme}.webp`} alt="Little Corner paw" />;
}

function BrandLogo({ theme = 'green', small = false }) {
  const safeTheme = THEMES.some((item) => item.id === theme) ? theme : 'green';
  return <img className={`brand-wordmark ${small ? 'brand-wordmark-small' : ''}`} src={`/branding/${safeTheme}.webp`} alt="Little Corner" />;
}

function ItemActions({ onEdit, onDelete, label = 'item' }) {
  if (!onEdit && !onDelete) return null;
  return <div className="item-actions">
    {onEdit && <button type="button" className="icon-button" onClick={onEdit} title={`Edit ${label}`} aria-label={`Edit ${label}`}><Pencil size={14} /></button>}
    {onDelete && <button type="button" className="icon-button danger" onClick={onDelete} title={`Delete ${label}`} aria-label={`Delete ${label}`}><Trash2 size={14} /></button>}
  </div>;
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('PUPPY');
  const [form, setForm] = useState({ name: '', email: '', password: '', space_name: 'Our little corner', invite_code: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const path = mode === 'login' ? '/auth/login' : mode === 'create' ? '/auth/register-owner' : '/auth/join';
      const payload = mode === 'login' ? { email: form.email, password: form.password } : mode === 'create' ? form : { ...form, role };
      const result = await api(path, { method: 'POST', body: payload });
      localStorage.setItem('little_corner_token', result.token); localStorage.removeItem('petal_token');
      onAuth();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function demo(which) {
    setBusy(true); setError('');
    const credentials = which === 'owner'
      ? { email: 'owner@petal.house', password: 'garden123' }
      : { email: 'puppy@petal.house', password: 'garden123' };
    try {
      const result = await api('/auth/login', { method: 'POST', body: credentials });
      localStorage.setItem('little_corner_token', result.token); localStorage.removeItem('petal_token'); onAuth();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell" data-theme="green">
    <div className="auth-decoration deco-one">✳</div><div className="auth-decoration deco-two">✿</div>
    <section className="auth-card">
      <div className="auth-brand"><BrandMark theme="green" /><BrandLogo theme="green" /></div>
      <div className="auth-photo" aria-label="A sunlit garden"><div className="photo-caption"><span className="eyebrow light">A LITTLE WORLD OF YOUR OWN</span><h1>Somewhere to<br /><em>grow together.</em></h1></div></div>
      <div className="auth-content">
        <div className="auth-heading"><span className="eyebrow">WELCOME TO YOUR LITTLE CORNER</span><h2>{mode === 'login' ? 'Come on in.' : mode === 'create' ? 'Plant your little space.' : 'Find your way home.'}</h2><p>{mode === 'login' ? 'A softer place for everyday things, little rituals and shared moments.' : mode === 'create' ? 'Start a space, then invite your favourite person to join.' : 'Use the invite code from your Owner to join your shared space.'}</p></div>
        <div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button><button className={mode === 'create' ? 'active' : ''} onClick={() => { setMode('create'); setError(''); }}>Create a space</button><button className={mode === 'join' ? 'active' : ''} onClick={() => { setMode('join'); setError(''); }}>Join</button></div>
        <form onSubmit={submit} className="auth-form">
          {mode !== 'login' && <label>Your name<input required minLength="2" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="What should we call you?" /></label>}
          <label>Email address<input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" /></label>
          <label>Password<input required minLength="8" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="At least 8 characters" /></label>
          {mode === 'create' && <label>Name your space<input required value={form.space_name} onChange={(e) => update('space_name', e.target.value)} placeholder="Our little corner" /></label>}
          {mode === 'join' && <><div className="role-choices"><button type="button" className={role === 'PUPPY' ? 'selected' : ''} onClick={() => setRole('PUPPY')}><PawPrint size={18} /> Puppy</button><button type="button" className={role === 'KITTEN' ? 'selected' : ''} onClick={() => setRole('KITTEN')}><PawPrint size={18} /> Kitten</button></div><label>Invitation code<input required value={form.invite_code} onChange={(e) => update('invite_code', e.target.value.toUpperCase())} placeholder="Your owner's invite code" /></label></>}
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button full" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Sign in to your space' : mode === 'create' ? 'Create my space' : `Join as ${ROLE_LABEL[role]}`}<ChevronRight size={17} /></button>
        </form>
        {mode === 'login' && <div className="demo-box"><div><span className="eyebrow">JUST LOOKING AROUND?</span><p>Explore the sample space with a demo account.</p></div><div className="demo-actions"><button onClick={() => demo('owner')} disabled={busy}>Owner demo</button><button onClick={() => demo('puppy')} disabled={busy}>Puppy demo</button></div></div>}
        <p className="auth-footnote"><Leaf size={13} /> Made for the little things that matter.</p>
      </div>
    </section>
    <footer className="auth-footer">LITTLE CORNER <span>·</span> A SHARED SPACE, JUST FOR YOU TWO</footer>
  </main>;
}

function SectionHeading({ eyebrow, title, description, action }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}

function Panel({ children, className = '' }) { return <section className={`panel ${className}`}>{children}</section>; }

function NewForm({ title, children, onSubmit, submitLabel = 'Add to our space', onCancel }) {
  return <form className="new-form" onSubmit={onSubmit}><div className="new-form-head"><strong>{title}</strong><button type="button" className="icon-button" onClick={onCancel}><X size={16} /></button></div>{children}<button className="primary-button compact" type="submit"><Plus size={15} />{submitLabel}</button></form>;
}

function Field({ label, value, onChange, placeholder, type = 'text', min, max, required = true }) {
  return <label className="field">{label}<input type={type} value={value} min={min} max={max} required={required} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
}

function HomePage({ data, onNavigate }) {
  const pet = data.members.find((m) => m.role !== 'OWNER');
  const pending = data.tasks.filter((task) => task.status === 'SUBMITTED').length;
  const completed = data.tasks.filter((task) => task.status === 'DONE').length;
  const bannerImage = homeBackgroundSource(data.space, data.me.theme_key || 'green');
  const bannerStyle = bannerImage ? { '--welcome-banner-image': `url("${bannerImage}")` } : undefined;
  return <>
    <div className="welcome-banner" style={bannerStyle}><div className="banner-copy"><span className="eyebrow light">A PLACE TO LAND</span><h2>{greeting()}, <em>{data.me.name}</em>.</h2><p>{data.space.quote}</p><div className="banner-meta"><span><Sparkles size={14} /> Little things, lovely days</span><span className="banner-divider">·</span><span>{data.space.name}</span></div></div><div className="banner-art"><span className="sun-disc" /><span className="hill hill-a" /><span className="hill hill-b" /><span className="wildflower flower-a">✿</span><span className="wildflower flower-b">✳</span></div></div>
    <div className="home-grid">
      <div className="home-main">
        <div className="section-mini-head"><div><span className="eyebrow">A LITTLE OVERVIEW</span><h3>Your shared garden</h3></div><span className="date-pill">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
        <div className="stat-grid">
          <button className="stat-card sage" onClick={() => onNavigate('tasks')}><span className="stat-icon"><CheckCircle2 size={18} /></span><strong>{data.tasks.filter(t => t.status === 'OPEN').length}</strong><span>Open tasks</span><small>little things to do <ArrowUpRight size={12} /></small></button>
          <button className="stat-card rose" onClick={() => onNavigate('journal')}><span className="stat-icon"><BookHeart size={18} /></span><strong>{data.posts.length}</strong><span>Journal notes</span><small>moments in words <ArrowUpRight size={12} /></small></button>
          <button className="stat-card lilac" onClick={() => onNavigate('goals')}><span className="stat-icon"><Target size={18} /></span><strong>{data.goals.filter(g => g.progress < g.target).length}</strong><span>Growing goals</span><small>one step at a time <ArrowUpRight size={12} /></small></button>
        </div>
        <Panel className="recent-panel"><div className="panel-title-row"><div><span className="eyebrow">FROM THE TO-DO LIST</span><h3>Little things in progress</h3></div><button className="text-link" onClick={() => onNavigate('tasks')}>See all <ChevronRight size={14} /></button></div>
          {data.tasks.slice(0, 3).map((task) => <div className="mini-task" key={task.id}><span className={`task-dot ${task.status.toLowerCase()}`}>{task.status === 'DONE' ? <Check size={13} /> : task.status === 'SUBMITTED' ? <Clock3 size={13} /> : <span />}</span><div className="mini-task-copy"><strong>{task.title}</strong><small>{task.status === 'SUBMITTED' ? 'Waiting for a little review' : task.status === 'DONE' ? 'All taken care of' : task.detail || 'A little task for today'}</small></div><span className="points-tag"><CoinIcon theme={data.me.theme_key} size={15} /> +{task.points} {pointUnit(data.space, task.points)}</span></div>)}
          {!data.tasks.length && <EmptyState text="No tasks just yet. Add a little something to get started." />}
        </Panel>
        <Panel className="quote-panel"><span className="quote-mark">“</span><p>There is no hurry in the garden. Everything grows in its own time.</p><span className="quote-credit">A NOTE TO KEEP CLOSE</span></Panel>
      </div>
      <aside className="home-side">
        <Panel className="members-panel"><span className="eyebrow">YOUR LITTLE HOUSEHOLD</span><h3>The people in here</h3>{data.members.map((member) => <div className="member-row" key={member.id}><div className={`avatar ${member.role.toLowerCase()}`}>{member.role === 'OWNER' ? '✿' : member.role === 'PUPPY' ? '♡' : '❀'}</div><div className="member-meta"><strong>{member.name}</strong><small>{ROLE_LABEL[member.role]}</small></div>{member.role !== 'OWNER' && data.me.preferences?.show_member_balances !== false && <span className="member-points"><CoinIcon theme={data.me.theme_key} size={17} /> {member.points === null ? 'Private' : member.points}</span>}</div>)}{data.me.preferences?.show_invite_code !== false && <div className="invite-code"><span>YOUR INVITE CODE</span><strong>{data.space.invite_code}</strong><small>Share this with your person.</small></div>}</Panel>
        {pet && <Panel className="points-panel points-feature"><div className="points-top"><span className="eyebrow">{pointName(data.space).toUpperCase()}</span><span className="points-flower">✳</span></div><div className="points-feature-main"><CoinIcon key={pet.points ?? 'private'} theme={data.me.theme_key} size={88} className="points-coin" /><div><div className="points-number">{pet.points === null ? 'Private' : pet.points.toLocaleString('en-US')}</div><span className="points-currency-label">{pointPlural(data.space)}</span></div></div><p>Every little effort deserves a little recognition.</p><div className="points-progress"><span style={{ width: `${pet.points === null ? 0 : Math.min(100, (pet.points % 200) / 2)}%` }} /></div><small>{pet.points === null ? 'Balance is private' : `${200 - (pet.points % 200)} ${pointPlural(data.space).toLowerCase()} until the next little milestone`}</small></Panel>}
        {data.me.preferences?.show_activity !== false && <Panel className="activity-panel"><span className="eyebrow">RECENT LITTLE THINGS</span><h3>Point notes</h3>{data.point_events.slice(0, 4).map((event) => <div className="activity-item" key={event.id}><span className={`activity-arrow ${event.amount < 0 ? 'negative' : ''}`}>{event.amount < 0 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}</span><div><strong>{event.reason}</strong><small>{event.account_name} · {dateLabel(event.created_at)}</small></div><b className={event.amount < 0 ? 'negative-text' : ''}>{event.amount > 0 ? '+' : ''}{event.amount} <small>{pointUnit(data.space, event.amount)}</small></b></div>)}{!data.point_events.length && <EmptyState text="Points will show up here." />}</Panel>}
      </aside>
    </div>
  </>;
}

function TasksPage({ data, refresh, flash }) {
  const isOwner = data.me.role === 'OWNER';
  const blankForm = () => ({ title: '', detail: '', points: '10', assignee_id: data.members.find(m => m.role !== 'OWNER')?.id || '' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [editing, setEditing] = useState(null);
  const [review, setReview] = useState(null);
  async function save(e) {
    e.preventDefault();
    const payload = { ...form, points: Number(form.points), assignee_id: form.assignee_id ? Number(form.assignee_id) : null };
    if (editing) {
      await api(`/tasks/${editing.id}`, { method: 'PATCH', body: payload });
      flash('Task details updated.');
    } else {
      await api('/tasks', { method: 'POST', body: payload });
      flash('A new task has been planted.');
    }
    setShowForm(false); setEditing(null); setForm(blankForm()); await refresh();
  }
  function beginEdit(task) {
    setEditing(task); setShowForm(false);
    setForm({ title: task.title, detail: task.detail || '', points: String(task.points), assignee_id: task.assignee_id ? String(task.assignee_id) : '' });
  }
  async function submitTask(id) { await api(`/tasks/${id}/submit`, { method: 'POST' }); await refresh(); flash('Task sent to the Owner for a little review.'); }
  async function reviewTask(approved) { const task = review; await api(`/tasks/${task.id}/review`, { method: 'PATCH', body: { approved, points: Number(task.points), feedback: '' } }); setReview(null); await refresh(); flash(approved ? 'Task approved. The points have been added.' : 'Task returned to the list.'); }
  async function removeTask(id) { if (!confirm('Delete this task from your space? This cannot be undone.')) return; await api(`/tasks/${id}`, { method: 'DELETE' }); await refresh(); flash('Task deleted.'); }
  return <><SectionHeading eyebrow="THE LITTLE TO-DO LIST" title="Tasks & little duties" description={isOwner ? 'Leave a thoughtful task, choose its points and let your Puppy or Kitten take it from there.' : `A few little things to do. Every completed task is a chance to earn ${pointPlural(data.space)}.`} action={isOwner && <button className="primary-button" onClick={() => { setEditing(null); setForm(blankForm()); setShowForm(!showForm); }}><Plus size={16} /> Add a task</button>} />
    {showForm && <NewForm title="Create a little task" onSubmit={save} onCancel={() => setShowForm(false)}><div className="form-grid"><Field label="Task name" value={form.title} onChange={v => setForm({ ...form, title: v })} placeholder="e.g. Tidy your desk" /><Field label={pointPlural(data.space)} type="number" min="0" value={form.points} onChange={v => setForm({ ...form, points: v })} placeholder="10" /></div><Field label="A little note (optional)" required={false} value={form.detail} onChange={v => setForm({ ...form, detail: v })} placeholder="Add a helpful detail…" /><label className="field">Assign to<select value={form.assignee_id} onChange={e => setForm({ ...form, assignee_id: e.target.value })}><option value="">Anyone in the household</option>{data.members.filter(m => m.role !== 'OWNER').map(m => <option value={m.id} key={m.id}>{m.name} · {ROLE_LABEL[m.role]}</option>)}</select></label></NewForm>}
    {editing && <NewForm title="Edit task" submitLabel="Save changes" onSubmit={save} onCancel={() => { setEditing(null); setForm(blankForm()); }}><div className="form-grid"><Field label="Task name" value={form.title} onChange={v => setForm({ ...form, title: v })} /><Field label={pointPlural(data.space)} type="number" min="0" value={form.points} onChange={v => setForm({ ...form, points: v })} /></div><Field label="A little note" required={false} value={form.detail} onChange={v => setForm({ ...form, detail: v })} /><label className="field">Assign to<select value={form.assignee_id} onChange={e => setForm({ ...form, assignee_id: e.target.value })}><option value="">Anyone in the household</option>{data.members.filter(m => m.role !== 'OWNER').map(m => <option value={m.id} key={m.id}>{m.name} · {ROLE_LABEL[m.role]}</option>)}</select></label></NewForm>}
    <div className="task-columns"><div><div className="list-label"><span>TO DO</span><b>{data.tasks.filter(t => t.status === 'OPEN').length}</b></div>{data.tasks.filter(t => t.status === 'OPEN').map(task => <TaskCard key={task.id} task={task} pointLabel={pointUnit(data.space, task.points)} theme={data.me.theme_key} owner={isOwner} onSubmit={() => submitTask(task.id)} onEdit={isOwner ? () => beginEdit(task) : null} onDelete={isOwner ? () => removeTask(task.id) : null} />)}{!data.tasks.some(t => t.status === 'OPEN') && <EmptyState text="Nothing waiting here. Enjoy the breathing room." />}</div>
    <div><div className="list-label"><span>{isOwner ? 'WAITING FOR YOUR REVIEW' : 'WAITING FOR REVIEW'}</span><b>{data.tasks.filter(t => t.status === 'SUBMITTED').length}</b></div>{data.tasks.filter(t => t.status === 'SUBMITTED').map(task => <TaskCard key={task.id} task={task} pointLabel={pointUnit(data.space, task.points)} theme={data.me.theme_key} owner={isOwner} onReview={() => setReview(task)} onEdit={isOwner ? () => beginEdit(task) : null} onDelete={isOwner ? () => removeTask(task.id) : null} />)}{!data.tasks.some(t => t.status === 'SUBMITTED') && <EmptyState text="No tasks waiting for a review." />}</div>
    <div><div className="list-label"><span>DONE & DUSTED</span><b>{data.tasks.filter(t => t.status === 'DONE').length}</b></div>{data.tasks.filter(t => t.status === 'DONE').map(task => <TaskCard key={task.id} task={task} pointLabel={pointUnit(data.space, task.points)} theme={data.me.theme_key} owner={isOwner} onEdit={isOwner ? () => beginEdit(task) : null} onDelete={isOwner ? () => removeTask(task.id) : null} />)}{!data.tasks.some(t => t.status === 'DONE') && <EmptyState text="Your first little victory will live here." />}</div></div>
    {review && <div className="modal-backdrop" onClick={() => setReview(null)}><div className="modal-card" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setReview(null)}><X size={18} /></button><span className="eyebrow">A LITTLE REVIEW</span><h3>{review.title}</h3><p>{review.assignee_name} says this task is done. Approve it and send the points?</p><label className="field">Points to award<input type="number" min="0" value={review.points} onChange={e => setReview({ ...review, points: e.target.value })} /></label><div className="modal-actions"><button className="secondary-button" onClick={() => reviewTask(false)}>Send back</button><button className="primary-button" onClick={() => reviewTask(true)}><Check size={15} /> Approve task</button></div></div></div>}
  </>;
}

function TaskCard({ task, owner, onSubmit, onReview, onEdit, onDelete, pointLabel = 'points', theme = 'green' }) {
  return <article className={`task-card ${task.status.toLowerCase()}`}><div className="task-card-top"><span className={`status-badge ${task.status.toLowerCase()}`}>{task.status === 'OPEN' ? 'To do' : task.status === 'SUBMITTED' ? 'Needs review' : 'Completed'}</span><span className="task-points"><CoinIcon theme={theme} size={17} /> {task.points} {pointLabel}</span></div><h3>{task.title}</h3><p>{task.detail || 'A little task, done with care.'}</p><div className="task-card-footer"><span>{task.assignee_name}</span><div>{!owner && task.status === 'OPEN' && <button className="tiny-action" onClick={onSubmit}><Check size={14} /> Mark done</button>}{owner && task.status === 'SUBMITTED' && <button className="tiny-action" onClick={onReview}><Check size={14} /> Review</button>}<ItemActions onEdit={onEdit} onDelete={onDelete} label="task" /></div></div></article>;
}

function JournalPage({ data, refresh, flash }) {
  const owner = data.me.role === 'OWNER';
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', body: '' });
  async function save(e) {
    e.preventDefault();
    if (editing) { await api(`/posts/${editing.id}`, { method: 'PATCH', body: form }); flash('Journal entry updated.'); }
    else { await api('/posts', { method: 'POST', body: form }); flash('Your note has been tucked into the journal.'); }
    setForm({ title: '', body: '' }); setEditing(null); setShowForm(false); await refresh();
  }
  function beginEdit(post) { setEditing(post); setShowForm(false); setForm({ title: post.title, body: post.body }); }
  async function remove(post) { if (!confirm('Delete this journal entry? This cannot be undone.')) return; await api(`/posts/${post.id}`, { method: 'DELETE' }); await refresh(); flash('Journal entry deleted.'); }
  return <><SectionHeading eyebrow="WORDS WORTH KEEPING" title="The shared journal" description="Small thoughts, long stories, passing moments. Leave a little note for each other." action={<button className="primary-button" onClick={() => { setEditing(null); setForm({ title: '', body: '' }); setShowForm(!showForm); }}><Plus size={16} /> Write a note</button>} />
    {showForm && <NewForm title="Write something to remember" onSubmit={save} onCancel={() => setShowForm(false)}><Field label="A title for this note" value={form.title} required={false} onChange={v => setForm({ ...form, title: v })} placeholder="A soft kind of Sunday" /><label className="field">Your note<textarea required rows="4" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Write whatever is on your mind…" /></label></NewForm>}
    {editing && <NewForm title="Edit journal entry" submitLabel="Save changes" onSubmit={save} onCancel={() => { setEditing(null); setForm({ title: '', body: '' }); }}><Field label="Title" value={form.title} onChange={v => setForm({ ...form, title: v })} /><label className="field">Your note<textarea required rows="4" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} /></label></NewForm>}
    <div className="journal-grid">{data.posts.map((post, i) => { const canManage = owner || post.author_id === data.me.id; return <article className={`journal-card journal-${i % 3}`} key={post.id}><span className="journal-date">{dateLabel(post.created_at)}</span><div className="journal-stamp">{i % 3 === 0 ? '✳' : i % 3 === 1 ? '❀' : '✿'}</div><h3>{post.title}</h3><p>{post.body}</p>{post.image_url && <img src={assetUrl(post.image_url)} alt="Journal memory" /> }<div className="journal-author"><span className="author-dot">{post.author.slice(0, 1).toUpperCase()}</span> written by {post.author}<ItemActions onEdit={canManage ? () => beginEdit(post) : null} onDelete={canManage ? () => remove(post) : null} label="journal entry" /></div></article>; })}{!data.posts.length && <EmptyState text="Your journal is waiting for its first page." />}</div>
  </>;
}

function AlbumPage({ data, refresh, flash }) {
  const owner = data.me.role === 'OWNER';
  const [showForm, setShowForm] = useState(false); const [caption, setCaption] = useState(''); const [file, setFile] = useState(null); const [editFile, setEditFile] = useState(null); const [busy, setBusy] = useState(false); const [editing, setEditing] = useState(null);
  async function upload(e) { e.preventDefault(); if (!file) return; setBusy(true); const body = new FormData(); body.append('file', file); body.append('caption', caption || 'A moment to keep'); try { await api('/album/upload', { method: 'POST', body }); setShowForm(false); setFile(null); setCaption(''); await refresh(); flash('A new memory has found its place in the album.'); } finally { setBusy(false); } }
  async function saveEdit(e) {
    e.preventDefault(); setBusy(true);
    try {
      if (editFile) { const body = new FormData(); body.append('file', editFile); body.append('caption', caption); await api(`/album/${editing.id}/replace-image`, { method: 'POST', body }); }
      else { await api(`/album/${editing.id}`, { method: 'PATCH', body: { caption } }); }
      setEditing(null); setCaption(''); setEditFile(null); await refresh(); flash('Album memory updated.');
    } finally { setBusy(false); }
  }
  function beginEdit(item) { setEditing(item); setShowForm(false); setCaption(item.caption); setEditFile(null); }
  async function remove(item) { if (!confirm('Delete this album memory? This cannot be undone.')) return; await api(`/album/${item.id}`, { method: 'DELETE' }); await refresh(); flash('Album memory deleted.'); }
  return <><SectionHeading eyebrow="THE DAYS WE WANT TO KEEP" title="Our little album" description="A collection of places, faces and ordinary moments that became special." action={<button className="primary-button" onClick={() => { setEditing(null); setCaption(''); setFile(null); setShowForm(!showForm); }}><ImagePlus size={16} /> Add a memory</button>} />
    {showForm && <NewForm title="Add a photograph" onSubmit={upload} onCancel={() => setShowForm(false)} submitLabel={busy ? 'Adding…' : 'Keep this memory'}><Field label="A small caption" value={caption} required={false} onChange={setCaption} placeholder="The afternoon light was lovely" /><label className="upload-zone"><Camera size={23} /><strong>{file ? file.name : 'Choose a photograph'}</strong><span>JPG, PNG, WEBP or GIF · up to 8 MB</span><input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} /></label></NewForm>}
    {editing && <NewForm title="Edit album memory" onSubmit={saveEdit} submitLabel={busy ? 'Saving…' : 'Save changes'} onCancel={() => { setEditing(null); setCaption(''); setEditFile(null); }}><Field label="Caption" value={caption} required={false} onChange={setCaption} /><label className="upload-zone"><Camera size={23} /><strong>{editFile ? editFile.name : 'Keep current photograph or choose a replacement'}</strong><span>Optional replacement · JPG, PNG, WEBP or GIF · up to 8 MB</span><input type="file" accept="image/*" onChange={e => setEditFile(e.target.files?.[0] || null)} /></label></NewForm>}
    <div className="album-grid">{data.album.map((item, i) => { const canManage = owner || item.author_id === data.me.id; return <article className="album-item" key={item.id}><div className={`album-photo photo-tone-${i % 4}`}><img src={assetUrl(item.image_url)} alt={item.caption} loading="lazy" /></div><div className="album-caption"><span>{item.author} · {dateLabel(item.created_at)}</span><strong>{item.caption}</strong><ItemActions onEdit={canManage ? () => beginEdit(item) : null} onDelete={canManage ? () => remove(item) : null} label="album memory" /></div></article>; })}{!data.album.length && <EmptyState text="Your album is waiting for its first photograph." />}</div>
  </>;
}

function HabitsPage({ data, refresh, flash }) {
  const owner = data.me.role === 'OWNER'; const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState({ title: '', detail: '', frequency: 'Daily' });
  async function save(e) { e.preventDefault(); if (editing) { await api(`/habits/${editing.id}`, { method: 'PATCH', body: form }); flash('Habit updated.'); } else { await api('/habits', { method: 'POST', body: form }); flash('A new little ritual has been added.'); } setForm({ title: '', detail: '', frequency: 'Daily' }); setEditing(null); setShowForm(false); await refresh(); }
  function beginEdit(habit) { setEditing(habit); setShowForm(false); setForm({ title: habit.title, detail: habit.detail || '', frequency: habit.frequency }); }
  async function remove(habit) { if (!confirm('Delete this habit? Its current streak will be removed.')) return; await api(`/habits/${habit.id}`, { method: 'DELETE' }); await refresh(); flash('Habit deleted.'); }
  async function check(id) { await api(`/habits/${id}/checkin`, { method: 'POST' }); await refresh(); flash('A little ritual, kept. Well done.'); }
  return <><SectionHeading eyebrow="LITTLE RITUALS, LOVELY RHYTHMS" title="Habits to grow" description="Gentle routines are built one ordinary day at a time." action={owner && <button className="primary-button" onClick={() => { setEditing(null); setForm({ title: '', detail: '', frequency: 'Daily' }); setShowForm(!showForm); }}><Plus size={16} /> Add a habit</button>} />
    {showForm && <NewForm title="Plant a new habit" onSubmit={save} onCancel={() => setShowForm(false)}><Field label="Habit name" value={form.title} onChange={v => setForm({ ...form, title: v })} placeholder="Take a little walk" /><Field label="A helpful note" value={form.detail} required={false} onChange={v => setForm({ ...form, detail: v })} placeholder="A few minutes are enough" /><label className="field">Frequency<select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}><option>Daily</option><option>Weekdays</option><option>Weekly</option><option>Whenever you can</option></select></label></NewForm>}
    {editing && <NewForm title="Edit habit" submitLabel="Save changes" onSubmit={save} onCancel={() => { setEditing(null); setForm({ title: '', detail: '', frequency: 'Daily' }); }}><Field label="Habit name" value={form.title} onChange={v => setForm({ ...form, title: v })} /><Field label="A helpful note" required={false} value={form.detail} onChange={v => setForm({ ...form, detail: v })} /><label className="field">Frequency<select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}><option>Daily</option><option>Weekdays</option><option>Weekly</option><option>Whenever you can</option></select></label></NewForm>}
    <div className="habit-grid">{data.habits.map((habit, i) => <article className={`habit-card habit-${i % 3}`} key={habit.id}><div className="habit-card-actions"><div className="habit-icon"><Sprout size={21} /></div>{owner && <ItemActions onEdit={() => beginEdit(habit)} onDelete={() => remove(habit)} label="habit" />}</div><span className="eyebrow">{habit.frequency.toUpperCase()}</span><h3>{habit.title}</h3><p>{habit.detail}</p><div className="streak-line"><span>Current streak</span><strong>{habit.streak} {habit.streak === 1 ? 'day' : 'days'}</strong></div><button className={habit.checked_today ? 'secondary-button checked-button' : 'primary-button'} disabled={habit.checked_today} onClick={() => check(habit.id)}>{habit.checked_today ? <><Check size={15} /> Done for today</> : <><Plus size={15} /> Check in today</>}</button></article>)}{!data.habits.length && <EmptyState text="Start with one small ritual you would like to keep." />}</div>
  </>;
}

function GoalsPage({ data, refresh, flash }) {
  const owner = data.me.role === 'OWNER'; const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState({ title: '', detail: '', target: '10' });
  async function save(e) { e.preventDefault(); const payload = { ...form, target: Number(form.target) }; if (editing) { await api(`/goals/${editing.id}`, { method: 'PATCH', body: payload }); flash('Goal updated.'); } else { await api('/goals', { method: 'POST', body: payload }); flash('A new goal is on the horizon.'); } setForm({ title: '', detail: '', target: '10' }); setEditing(null); setShowForm(false); await refresh(); }
  function beginEdit(goal) { setEditing(goal); setShowForm(false); setForm({ title: goal.title, detail: goal.detail || '', target: String(goal.target) }); }
  async function remove(goal) { if (!confirm('Delete this goal and its progress? This cannot be undone.')) return; await api(`/goals/${goal.id}`, { method: 'DELETE' }); await refresh(); flash('Goal deleted.'); }
  async function increment(id) { await api(`/goals/${id}/progress`, { method: 'POST', body: { amount: 1 } }); await refresh(); flash('One little step closer.'); }
  return <><SectionHeading eyebrow="SOMETHING TO LOOK FORWARD TO" title="Things we're growing towards" description="Big plans become gentler when you break them into little steps." action={owner && <button className="primary-button" onClick={() => { setEditing(null); setForm({ title: '', detail: '', target: '10' }); setShowForm(!showForm); }}><Plus size={16} /> Add a goal</button>} />
    {showForm && <NewForm title="Set a shared goal" onSubmit={save} onCancel={() => setShowForm(false)}><Field label="What are we working towards?" value={form.title} onChange={v => setForm({ ...form, title: v })} placeholder="Save for a little trip" /><Field label="A note about this goal" required={false} value={form.detail} onChange={v => setForm({ ...form, detail: v })} placeholder="A weekend somewhere green" /><Field label="Steps to complete" type="number" min="1" value={form.target} onChange={v => setForm({ ...form, target: v })} /></NewForm>}
    {editing && <NewForm title="Edit goal" submitLabel="Save changes" onSubmit={save} onCancel={() => { setEditing(null); setForm({ title: '', detail: '', target: '10' }); }}><Field label="Goal name" value={form.title} onChange={v => setForm({ ...form, title: v })} /><Field label="A note about this goal" required={false} value={form.detail} onChange={v => setForm({ ...form, detail: v })} /><Field label="Steps to complete" type="number" min={editing.progress} value={form.target} onChange={v => setForm({ ...form, target: v })} /></NewForm>}
    <div className="goals-list">{data.goals.map((goal, i) => { const percent = Math.min(100, Math.round(goal.progress / goal.target * 100)); return <Panel className="goal-card" key={goal.id}><div className={`goal-illustration goal-art-${i % 3}`}>{i % 3 === 0 ? <Sprout size={26} /> : i % 3 === 1 ? <Flower2 size={26} /> : <Leaf size={26} />}</div><div className="goal-content"><div className="goal-title-row"><div><span className="eyebrow">{percent === 100 ? 'GROWN INTO SOMETHING LOVELY' : 'A SHARED GOAL'}</span><h3>{goal.title}</h3></div><strong>{percent}%</strong></div><p>{goal.detail}</p><div className="progress-track"><span style={{ width: `${percent}%` }} /></div><div className="goal-bottom"><span>{goal.progress} of {goal.target} little steps</span>{percent < 100 && <button className="text-link" onClick={() => increment(goal.id)}>Add a step <Plus size={14} /></button>}</div></div>{owner && <ItemActions onEdit={() => beginEdit(goal)} onDelete={() => remove(goal)} label="goal" />}</Panel>; })}{!data.goals.length && <EmptyState text="Choose something lovely to work towards together." />}</div>
  </>;
}

function RewardsPage({ data, refresh, flash }) {
  const owner = data.me.role === 'OWNER'; const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState(null); const [claimingId, setClaimingId] = useState(null); const [form, setForm] = useState({ title: '', detail: '', cost: '50' });
  async function save(e) { e.preventDefault(); const payload = { ...form, cost: Number(form.cost) }; if (editing) { await api(`/rewards/${editing.id}`, { method: 'PATCH', body: payload }); flash('Treasure updated.'); } else { await api('/rewards', { method: 'POST', body: payload }); flash('A new treasure is ready to be earned.'); } setForm({ title: '', detail: '', cost: '50' }); setEditing(null); setShowForm(false); await refresh(); }
  function beginEdit(reward) { setEditing(reward); setShowForm(false); setForm({ title: reward.title, detail: reward.detail || '', cost: String(reward.cost) }); }
  async function remove(reward) { if (!confirm('Remove this reward from the available shelf? Past redemptions will remain in the history.')) return; await api(`/rewards/${reward.id}`, { method: 'DELETE' }); await refresh(); flash('Reward removed from the shelf.'); }
  async function claim(id) {
    if (claimingId) return;
    setClaimingId(id);
    try {
      const key = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await api(`/rewards/${id}/claim`, { method: 'POST', body: { idempotency_key: key } });
      await refresh(); flash('A little treat has been claimed. Enjoy it.');
    } finally { setClaimingId(null); }
  }
  const pet = data.members.find(m => m.role !== 'OWNER'); const points = owner ? (pet?.points ?? null) : data.me.points;
  const claims = data.redeemed_rewards || [];
  const myClaimedIds = new Set(claims.filter(claim => claim.account_id === data.me.id).map(claim => claim.reward_id).filter(Boolean));
  const availableRewards = owner ? data.rewards : data.rewards.filter(reward => !myClaimedIds.has(reward.id));
  return <><SectionHeading eyebrow="LITTLE TREASURES, WELL EARNED" title="The reward shelf" description={owner ? 'Create thoughtful rewards for your Puppy or Kitten to save up for.' : `Save your ${pointPlural(data.space)} for something you would really enjoy.`} action={owner && <button className="primary-button" onClick={() => { setEditing(null); setForm({ title: '', detail: '', cost: '50' }); setShowForm(!showForm); }}><Plus size={16} /> Add a reward</button>} />
    <div className="reward-balance"><CoinIcon theme={data.me.theme_key} size={64} className="balance-coin" /><div><span className="eyebrow">{owner ? `${pet?.name || 'YOUR PUPPY'}'S CURRENT BALANCE` : 'YOUR LITTLE SAVINGS'}</span><strong>{points === null ? 'Private' : points.toLocaleString('en-US')} <small>{pointPlural(data.space)}</small></strong></div><p>Good things are worth looking forward to.</p></div>
    {showForm && <NewForm title="Add a little treasure" onSubmit={save} onCancel={() => setShowForm(false)}><Field label="Reward name" value={form.title} onChange={v => setForm({ ...form, title: v })} placeholder="Choose tonight's movie" /><Field label="A little description" value={form.detail} required={false} onChange={v => setForm({ ...form, detail: v })} placeholder="You get the final say" /><Field label="Point cost" type="number" min="1" value={form.cost} onChange={v => setForm({ ...form, cost: v })} /></NewForm>}
    {editing && <NewForm title="Edit treasure" submitLabel="Save changes" onSubmit={save} onCancel={() => { setEditing(null); setForm({ title: '', detail: '', cost: '50' }); }}><Field label="Reward name" value={form.title} onChange={v => setForm({ ...form, title: v })} /><Field label="A little description" required={false} value={form.detail} onChange={v => setForm({ ...form, detail: v })} /><Field label="Point cost" type="number" min="1" value={form.cost} onChange={v => setForm({ ...form, cost: v })} /></NewForm>}
    <div className="rewards-grid">{availableRewards.map((reward, i) => <article className={`reward-card reward-${i % 3}`} key={reward.id}><div className="reward-art">{i % 3 === 0 ? <Gift size={25} /> : i % 3 === 1 ? <Flower2 size={25} /> : <Sparkles size={25} />}</div><span className="eyebrow">A LITTLE TREAT</span><h3>{reward.title}</h3><p>{reward.detail}</p><div className="reward-footer"><strong><CoinIcon theme={data.me.theme_key} size={19} /> {reward.cost} {pointUnit(data.space, reward.cost)}</strong>{!owner && <button className="primary-button compact" disabled={claimingId === reward.id || points === null || points < reward.cost} onClick={() => claim(reward.id)}>{claimingId === reward.id ? 'Claiming…' : 'Claim'}</button>}</div>{!owner && points < reward.cost && <small className="need-more">You need {reward.cost - points} more {pointPlural(data.space)}</small>}{owner && <ItemActions onEdit={() => beginEdit(reward)} onDelete={() => remove(reward)} label="treasure" />}</article>)}{!availableRewards.length && <EmptyState text={owner ? 'The reward shelf is waiting for its first little treasure.' : 'You have claimed every available little treasure.'} />}</div>
    <div className="redeemed-section"><div className="redeemed-heading"><div><span className="eyebrow">KEPT CLOSE</span><h3>{owner ? 'Redeemed by your little household' : 'My redeemed rewards'}</h3><p>{owner ? 'A little record of the treasures each person has claimed.' : 'Your claimed rewards, gathered in one place.'}</p></div><span className="redeemed-count">{claims.length}</span></div>
      <div className="redeemed-grid">{claims.map((claim, i) => <article className={`redeemed-card redeemed-${i % 3}`} key={claim.id}><div className="redeemed-card-top"><span className="redeemed-status">{claim.status === 'REDEEMED' ? 'Redeemed' : claim.status}</span><span>{dateLabel(claim.claimed_at)}</span></div><h4>{claim.title}</h4><p>{claim.detail || 'A little reward worth remembering.'}</p><div className="redeemed-card-foot"><span>{owner ? `${claim.account_name} · ${ROLE_LABEL[claim.account_role] || claim.account_role}` : 'Your little treasure'}</span><strong><CoinIcon theme={data.me.theme_key} size={16} /> {claim.cost} {pointUnit(data.space, claim.cost)}</strong></div></article>)}{!claims.length && <EmptyState text={owner ? 'Your household has not claimed any rewards yet.' : 'Your first little treasure will appear here.'} />}</div>
    </div>
  </>;
}

function SettingsPage({ data, refresh, flash, onLogout, onThemeChange }) {
  const owner = data.me.role === 'OWNER';
  const canManageHomeBackground = data.me.role === 'OWNER' || data.me.role === 'PUPPY';
  const [section, setSection] = useState('account');
  const [profile, setProfile] = useState({ name: data.me.name, email: data.me.email });
  const [spaceForm, setSpaceForm] = useState({
    name: data.space.name, description: data.space.description || '', quote: data.space.quote,
    points_name: pointName(data.space), points_singular: pointSingular(data.space), points_plural: pointPlural(data.space),
  });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm: '' });
  const [target, setTarget] = useState(data.members.find((member) => member.role !== 'OWNER')?.id || '');
  const [amount, setAmount] = useState('10');
  const [reason, setReason] = useState('A little encouragement');
  const [preferences, setPreferences] = useState({
    notifications: true, show_activity: true, show_member_balances: true, show_invite_code: true, share_balance: true, ...(data.me.preferences || {}),
  });
  const [selectedTheme, setSelectedTheme] = useState(data.me.theme_key || 'green');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [memberNames, setMemberNames] = useState(Object.fromEntries(data.members.filter(m => m.role !== 'OWNER').map(m => [m.id, m.name])));
  const petMembers = data.members.filter((member) => member.role !== 'OWNER');
  const pet = petMembers[0];
  const pointsBalance = owner ? (pet?.points ?? null) : data.me.points;

  async function saveAccount(event) {
    event.preventDefault();
    await api('/account', { method: 'PATCH', body: profile });
    await refresh();
    flash('Your account details have been saved.');
  }
  async function savePassword(event) {
    event.preventDefault();
    if (passwords.new_password !== passwords.confirm) { flash('The new passwords do not match.'); return; }
    await api('/account/password', { method: 'POST', body: { current_password: passwords.current_password, new_password: passwords.new_password } });
    setPasswords({ current_password: '', new_password: '', confirm: '' });
    flash('Your password has been updated.');
  }
  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData(); body.append('file', file);
    setAvatarBusy(true);
    try { await api('/account/avatar', { method: 'POST', body }); await refresh(); flash('Your profile picture has been updated.'); }
    finally { setAvatarBusy(false); event.target.value = ''; }
  }
  async function saveSpace(event) {
    event.preventDefault();
    await api('/space', { method: 'PATCH', body: spaceForm });
    await refresh(); flash('Your shared space has been updated.');
  }
  async function saveTheme(theme) {
    setSelectedTheme(theme);
    try { await onThemeChange(theme); flash(`${THEMES.find(item => item.id === theme)?.label} theme applied.`); }
    catch { setSelectedTheme(data.me.theme_key || 'green'); }
  }
  async function savePreferences(event) {
    event.preventDefault();
    await api('/account/preferences', { method: 'PATCH', body: { preferences } });
    await refresh(); flash('Your preferences have been saved.');
  }
  async function adjustPoints(event) {
    event.preventDefault();
    if (!target || !Number(amount)) return;
    await api('/points/adjust', { method: 'POST', body: { account_id: Number(target), amount: Number(amount), reason } });
    await refresh(); flash(`${amount > 0 ? 'Points added' : 'Points removed'} successfully.`);
  }
  async function regenerateInvite() {
    if (!confirm('Create a new invitation code? The old code will stop working.')) return;
    await api('/space/invite-code', { method: 'POST' }); await refresh(); flash('A new invitation code is ready.');
  }
  async function renameMember(id) {
    await api(`/space/members/${id}`, { method: 'PATCH', body: { name: memberNames[id] } });
    await refresh(); flash('Participant name updated.');
  }
  async function uploadHomeBackground(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      flash('Please choose a JPG, PNG, WEBP or GIF image.'); event.target.value = ''; return;
    }
    if (file.size > 8 * 1024 * 1024) {
      flash('Home background images must be 8 MB or smaller.'); event.target.value = ''; return;
    }
    const body = new FormData(); body.append('file', file);
    setBackgroundBusy(true);
    try {
      await api('/space/home-background', { method: 'POST', body });
      await refresh();
      flash('Your shared Home background has been updated.');
    } catch (error) {
      flash(error.message || 'The background could not be uploaded.');
    } finally {
      setBackgroundBusy(false);
      event.target.value = '';
    }
  }
  async function restoreHomeBackground() {
    if (!data.space.home_background_url || backgroundBusy) return;
    if (!confirm('Restore the default background for the selected theme?')) return;
    setBackgroundBusy(true);
    try {
      await api('/space/home-background', { method: 'DELETE' });
      await refresh();
      flash('The default theme background has been restored.');
    } catch (error) {
      flash(error.message || 'The default background could not be restored.');
    } finally {
      setBackgroundBusy(false);
    }
  }
  const sections = [
    ['account', 'Account', 'user-round'],
    ...(owner ? [['space', 'Space', 'house']] : []),
    ['appearance', 'Appearance', 'palette'],
    ...(canManageHomeBackground ? [['home-background', 'Home Background', 'image']] : []),
    ['preferences', 'Preferences', 'sliders-horizontal'],
    ['points', 'Points', 'coins'],
  ];
  return <>
    <SectionHeading eyebrow="A FEW DETAILS TO MAKE THIS YOURS" title="Settings" description="Shape your little corner, your account and the small details you share." />
    <div className="settings-layout">
      <nav className="settings-nav" aria-label="Settings sections">{sections.map(([id, label, icon]) => <button key={id} className={section === id ? 'active' : ''} onClick={() => setSection(id)}><span className="settings-nav-dot" />{label}</button>)}<div className="settings-nav-foot"><button onClick={onLogout}><LogOut size={15} /> Sign out</button></div></nav>
      <div className="settings-content">
        {section === 'account' && <>
          <Panel className="settings-panel"><span className="eyebrow">YOUR PERSONAL DETAILS</span><h3>Account settings</h3><p className="panel-description">Keep your sign-in details and profile up to date.</p>
            <div className="profile-avatar-row">{data.me.avatar_url ? <img src={assetUrl(data.me.avatar_url)} alt="Your profile" className="profile-avatar" /> : <div className="profile-avatar profile-avatar-placeholder">{data.me.name.slice(0,1).toUpperCase()}</div>}<div><strong>{data.me.name}</strong><small>{ROLE_LABEL[data.me.role]}</small><label className="secondary-button upload-avatar-button">{avatarBusy ? 'Uploading…' : 'Change picture'}<input type="file" accept="image/*" onChange={uploadAvatar} disabled={avatarBusy} /></label></div></div>
            <form className="settings-form" onSubmit={saveAccount}><Field label="Display name" value={profile.name} onChange={value => setProfile(old => ({ ...old, name: value }))} placeholder="Your name" /><Field label="Email address / login" type="email" value={profile.email} onChange={value => setProfile(old => ({ ...old, email: value }))} placeholder="you@example.com" /><button className="primary-button" type="submit">Save account details <Check size={15} /></button></form>
          </Panel>
          <Panel className="settings-panel"><span className="eyebrow">KEEP YOUR ACCOUNT SECURE</span><h3>Change password</h3><p className="panel-description">Choose a password only you know. Use at least eight characters.</p><form className="settings-form" onSubmit={savePassword}><Field label="Current password" type="password" value={passwords.current_password} onChange={value => setPasswords(old => ({ ...old, current_password: value }))} placeholder="Your current password" /><Field label="New password" type="password" value={passwords.new_password} onChange={value => setPasswords(old => ({ ...old, new_password: value }))} placeholder="At least 8 characters" /><Field label="Confirm new password" type="password" value={passwords.confirm} onChange={value => setPasswords(old => ({ ...old, confirm: value }))} placeholder="Type it again" /><button className="primary-button" type="submit">Update password <Check size={15} /></button></form></Panel>
        </>}
        {section === 'space' && owner && <>
          <Panel className="settings-panel"><span className="eyebrow">YOUR SHARED WORLD</span><h3>Space details</h3><p className="panel-description">Set the name, description and welcome note for both of you.</p><form className="settings-form" onSubmit={saveSpace}><Field label="Space name" value={spaceForm.name} onChange={value => setSpaceForm(old => ({ ...old, name: value }))} placeholder="Little Corner" /><Field label="Description" required={false} value={spaceForm.description} onChange={value => setSpaceForm(old => ({ ...old, description: value }))} placeholder="A small shared space for two" /><label className="field">Home welcome message<textarea rows="3" maxLength="240" value={spaceForm.quote} onChange={event => setSpaceForm(old => ({ ...old, quote: event.target.value }))} /></label><button className="primary-button" type="submit">Save space details <Check size={15} /></button></form></Panel>
          <Panel className="settings-panel"><span className="eyebrow">THE PEOPLE IN YOUR CORNER</span><h3>Participant names</h3>{petMembers.map(member => <div className="member-name-editor" key={member.id}><Field label={`${ROLE_LABEL[member.role]} display name`} value={memberNames[member.id] || member.name} onChange={value => setMemberNames(old => ({ ...old, [member.id]: value }))} placeholder="Their display name" /><button className="secondary-button" onClick={() => renameMember(member.id)}>Save name</button></div>)}</Panel>
          <Panel className="settings-panel"><span className="eyebrow">INVITE YOUR PERSON</span><h3>Invitation code</h3><div className="large-invite-code">{data.space.invite_code}</div><p className="panel-description">Share this code with your Puppy or Kitten. Regenerating it will invalidate the previous code.</p><div className="inline-actions"><button className="secondary-button" onClick={() => navigator.clipboard?.writeText(data.space.invite_code)}>Copy code</button><button className="secondary-button" onClick={regenerateInvite}>Generate new code</button></div></Panel>
        </>}
        {section === 'appearance' && <Panel className="settings-panel"><span className="eyebrow">A COLOUR FOR YOUR CORNER</span><h3>Choose your palette</h3><p className="panel-description">Your choice changes the full interface and your coin artwork. It is saved to your account, so it stays yours when you return.</p><div className="theme-grid">{THEMES.map(theme => <button type="button" className={`theme-option ${selectedTheme === theme.id ? 'selected' : ''}`} key={theme.id} onClick={() => saveTheme(theme.id)}><span className="theme-preview" style={{ background: theme.soft }}><i style={{ background: theme.color }} /><i style={{ background: theme.soft, border: `2px solid ${theme.color}` }} /><i style={{ background: theme.color, opacity: .55 }} /></span><strong>{theme.label}</strong><small>{selectedTheme === theme.id ? 'Currently selected' : 'Use this palette'}</small>{selectedTheme === theme.id && <CheckCircle2 size={16} />}</button>)}</div><div className="theme-note"><CoinIcon theme={selectedTheme} size={54} /><span><strong>{THEMES.find(item => item.id === selectedTheme)?.label} coin</strong><small>The paw coin follows your selected palette.</small></span></div></Panel>}
        {section === 'home-background' && canManageHomeBackground && <Panel className="settings-panel home-background-panel">
          <span className="eyebrow">A SCENE FOR YOUR SHARED HOME</span>
          <h3>Home Background</h3>
          <p className="panel-description">The default scene follows your selected colour theme. A custom image is shared with your space and stays in place when either of you changes themes.</p>
          <div className="home-background-preview-card">
            <img src={homeBackgroundSource(data.space, selectedTheme)} alt={`${THEMES.find(item => item.id === selectedTheme)?.label || 'Current'} Home background preview`} />
            <div className="home-background-preview-meta">
              <div><strong>{data.space.home_background_url ? 'Custom background' : `${THEMES.find(item => item.id === selectedTheme)?.label || 'Green'} theme default`}</strong><small>{data.space.home_background_url ? 'Shared with everyone in this corner.' : 'Automatically changes when your theme changes.'}</small></div>
              <span className="home-background-status">{data.space.home_background_url ? 'CUSTOM' : 'DEFAULT'}</span>
            </div>
          </div>
          <div className="inline-actions home-background-actions">
            <label className={`secondary-button home-background-upload ${backgroundBusy ? 'is-busy' : ''}`}>
              <ImagePlus size={15} /> {backgroundBusy ? 'Uploading…' : data.space.home_background_url ? 'Replace image' : 'Upload image'}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={uploadHomeBackground} disabled={backgroundBusy} />
            </label>
            <button type="button" className="secondary-button" onClick={restoreHomeBackground} disabled={backgroundBusy || !data.space.home_background_url}>Restore theme default</button>
          </div>
          <p className="home-background-help">JPG, PNG, WEBP or GIF · Up to 8 MB. Owner and Puppy can update this shared image.</p>
        </Panel>}
        {section === 'preferences' && <Panel className="settings-panel"><span className="eyebrow">LITTLE PERSONAL PREFERENCES</span><h3>Preferences</h3><p className="panel-description">Choose what you would like to see around your shared space.</p><form className="settings-form" onSubmit={savePreferences}><label className="preference-row"><span><strong>Activity notifications</strong><small>Show a gentle notice when something changes.</small></span><input type="checkbox" checked={!!preferences.notifications} onChange={event => setPreferences(old => ({ ...old, notifications: event.target.checked }))} /></label><label className="preference-row"><span><strong>Show recent activity</strong><small>Keep the shared point history visible on Home.</small></span><input type="checkbox" checked={!!preferences.show_activity} onChange={event => setPreferences(old => ({ ...old, show_activity: event.target.checked }))} /></label><label className="preference-row"><span><strong>Show member balances</strong><small>Display points beside participant names.</small></span><input type="checkbox" checked={!!preferences.show_member_balances} onChange={event => setPreferences(old => ({ ...old, show_member_balances: event.target.checked }))} /></label><label className="preference-row"><span><strong>Share my point balance</strong><small>Let the other person see your balance on their Home page.</small></span><input type="checkbox" checked={!!preferences.share_balance} onChange={event => setPreferences(old => ({ ...old, share_balance: event.target.checked }))} /></label><label className="preference-row"><span><strong>Show invitation code on Home</strong><small>Keep the space code visible in the household panel.</small></span><input type="checkbox" checked={!!preferences.show_invite_code} onChange={event => setPreferences(old => ({ ...old, show_invite_code: event.target.checked }))} /></label><button className="primary-button" type="submit">Save preferences <Check size={15} /></button></form></Panel>}
        {section === 'points' && <>
          {owner && <Panel className="settings-panel"><span className="eyebrow">YOUR SPACE CURRENCY</span><h3>Name your points</h3><p className="panel-description">Give your little currency a name that feels right for the two of you. The labels update throughout the site.</p><form className="settings-form" onSubmit={saveSpace}><Field label="Currency name" value={spaceForm.points_name} onChange={value => setSpaceForm(old => ({ ...old, points_name: value }))} placeholder="Good Boy Points" /><div className="form-grid"><Field label="Singular" value={spaceForm.points_singular} onChange={value => setSpaceForm(old => ({ ...old, points_singular: value }))} placeholder="Good Boy Point" /><Field label="Plural" value={spaceForm.points_plural} onChange={value => setSpaceForm(old => ({ ...old, points_plural: value }))} placeholder="Good Boy Points" /></div><button className="primary-button" type="submit">Save point names <Check size={15} /></button></form></Panel>}
          <Panel className="settings-panel point-adjust-panel"><span className="eyebrow">A LITTLE GIVING & TAKING</span><h3>{owner ? 'Adjust a balance' : 'Your point balance'}</h3><div className="settings-balance"><CoinIcon key={pointsBalance ?? 'private'} theme={data.me.theme_key} size={70} /><div><strong>{pointsBalance === null ? 'Private' : pointsBalance.toLocaleString('en-US')}</strong><small>{pointPlural(data.space)}</small></div></div>
            {owner ? <form className="settings-form" onSubmit={adjustPoints}><label className="field">Choose your Puppy or Kitten<select value={target} onChange={event => setTarget(event.target.value)}><option value="">Select a person</option>{petMembers.map(member => <option value={member.id} key={member.id}>{member.name} · {ROLE_LABEL[member.role]}</option>)}</select></label><Field label="Amount (use a minus sign to remove)" type="number" min="-10000" max="10000" value={amount} onChange={setAmount} /><Field label="Reason" value={reason} onChange={setReason} placeholder="A little encouragement" /><button className="primary-button" type="submit" disabled={!target || Number(amount) === 0}>Update balance <CoinIcon theme={data.me.theme_key} size={18} /></button></form> : <p className="panel-description">Keep an eye on your balance as you complete little tasks and habits.</p>}
            <div className="point-history-list">{data.point_events.slice(0, 10).map(event => <div className="point-history-row" key={event.id}><span className={`activity-arrow ${event.amount < 0 ? 'negative' : ''}`}>{event.amount < 0 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}</span><span><strong>{event.reason}</strong><small>{event.account_name} · {dateLabel(event.created_at)}</small></span><b className={event.amount < 0 ? 'negative-text' : ''}>{event.amount > 0 ? '+' : ''}{event.amount} {pointUnit(data.space, event.amount)}</b></div>)}{!data.point_events.length && <EmptyState text="Your point story will begin here." />}</div>
          </Panel>
        </>}
      </div>
    </div>
  </>;
}
function EmptyState({ text }) { return <div className="empty-state"><span>✳</span><p>{text}</p></div>; }
function greeting() { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'; }

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(getToken()));
  const [data, setData] = useState(null);
  const [page, setPage] = useState('home');
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  async function refresh() {
    const result = await api('/dashboard'); setData(result);
  }
  function flash(message) { if (data?.me?.preferences?.notifications === false) return; setToast(message); window.clearTimeout(window.__littleCornerToast); window.__littleCornerToast = window.setTimeout(() => setToast(''), 3200); }
  useEffect(() => {
    const onApiError = (event) => flash(event.detail || 'Something went wrong. Please try again.');
    window.addEventListener('littlecorner:error', onApiError);
    return () => window.removeEventListener('littlecorner:error', onApiError);
  }, [data?.me?.preferences?.notifications]);

  useEffect(() => {
    const themeKey = data?.me?.theme_key || 'green';
    const selected = THEMES.find((item) => item.id === themeKey) || THEMES[0];
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', selected.color);
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) favicon.setAttribute('href', `/coins/${themeKey}.webp`);
  }, [data?.me?.theme_key]);

  useEffect(() => {
    if (!authenticated) { setLoading(false); return; }
    let alive = true;
    api('/dashboard').then(result => { if (alive) { setData(result); setError(''); } }).catch(err => { if (alive) { setError(err.message); if (err.message.toLowerCase().includes('sign in') || err.message.toLowerCase().includes('session')) { localStorage.removeItem('little_corner_token'); localStorage.removeItem('petal_token'); setAuthenticated(false); } } }).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [authenticated]);

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* local sign-out still works */ }
    localStorage.removeItem('little_corner_token'); localStorage.removeItem('petal_token'); setAuthenticated(false); setData(null); setPage('home');
  }

  if (!authenticated) return <AuthScreen onAuth={() => { setLoading(true); setAuthenticated(true); }} />;
  if (loading || !data) return <main className="loading-screen"><div className="loading-flower">✿</div><span>Gathering your little world…</span>{error && <button className="secondary-button" onClick={logout}>Back to sign in</button>}</main>;

  const pageContent = {
    home: <HomePage data={data} onNavigate={setPage} />,
    tasks: <TasksPage data={data} refresh={refresh} flash={flash} />,
    journal: <JournalPage data={data} refresh={refresh} flash={flash} />,
    album: <AlbumPage data={data} refresh={refresh} flash={flash} />,
    habits: <HabitsPage data={data} refresh={refresh} flash={flash} />,
    goals: <GoalsPage data={data} refresh={refresh} flash={flash} />,
    rewards: <RewardsPage data={data} refresh={refresh} flash={flash} />,
    settings: <SettingsPage data={data} refresh={refresh} flash={flash} onLogout={logout} onThemeChange={async (theme) => { const oldData = data; setData(current => ({ ...current, me: { ...current.me, theme_key: theme } })); try { await api('/account/preferences', { method: 'PATCH', body: { theme_key: theme } }); await refresh(); } catch (error) { setData(oldData); throw error; } }} />,
  };
  return <main className="app-background" data-theme={data.me.theme_key || 'green'}>
    <div className="app-shell">
      <header className="site-header"><div className="site-identity"><div className="site-avatar"><BrandMark theme={data.me.theme_key} /></div><div className="site-brand-copy"><BrandLogo theme={data.me.theme_key} /><p><strong>{data.space.name}</strong>{data.space.description ? ` · ${data.space.description}` : ' · a little shared world, just for you two'}</p></div></div><div className="header-right"><div className="signed-in"><span className="online-dot" /> {data.me.name} <span className="role-chip">{ROLE_LABEL[data.me.role]}</span></div><button className="header-signout" onClick={logout} title="Sign out"><LogOut size={16} /></button></div></header>
      <nav className="main-nav">{NAV.map(([id, label, Icon]) => <button key={id} onClick={() => setPage(id)} className={page === id ? 'active' : ''}><Icon size={16} strokeWidth={1.8} /><span>{label}</span></button>)}</nav>
      <section className="page-content">{pageContent[page]}</section>
      <footer className="site-footer"><span><BrandMark small theme={data.me.theme_key} /><BrandLogo theme={data.me.theme_key} small /></span><span>made for the little things that matter <i>✿</i></span><span>VERSION 1.3</span></footer>
    </div>
    {toast && <div className="toast-message"><CheckCircle2 size={16} />{toast}</div>}
  </main>;
}
