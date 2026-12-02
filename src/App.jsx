import { useState, useEffect, useContext, useRef } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Link, Navigate } from 'react-router-dom'
import { Bell, Dumbbell, Home as HomeIcon, Leaf, Moon, Sun, Globe, Menu, X, Check, Star, ShieldCheck, HeartPulse, UserCheck, Salad, Building2, Utensils, Stethoscope, Plus, Mail, Phone, MapPin, ArrowUpRight, ArrowRight, ArrowLeftRight, Droplets, ChevronLeft, ChevronRight, Quote, UserPlus, Target, ClipboardCheck, Trophy, CheckCircle2, Lock, User as UserIcon, LogOut } from 'lucide-react'
import { D, img } from './data'
import { Ctx, Auth, useT, useAuth } from './ctx'
import { AuthProvider } from './context/AuthContext'
import { Article, NotFound, LoginPage, RegisterPage, ConfirmEmailPage, ForgotPasswordPage, ResetPasswordPage, GoogleCallbackPage, ProfilePage, CaptainApplyPage, CaptainStatusPage, CaptainMyApplicationPage, CaptainResubmitPage } from './pages'

const Logo = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z" /></svg>
const Rich = ({ s }) => s.split('*').map((p, i) => (i % 2 ? <em key={i} className="ac">{p}</em> : p))
const IC = { Salad, UserCheck, HeartPulse, ShieldCheck, Dumbbell, Building2, Utensils, Stethoscope }
const STEP_IC = [UserPlus, Target, ClipboardCheck, Trophy]

function Head({ k }) {
  const t = useT(); const h = D.heads[k]
  return <div className="head"><span className="eyebrow">{t(D.eyebrows[k])}</span><h2><Rich s={t(h[0])} /></h2><p>{t(h[1])}</p></div>
}

function Count({ v }) {
  const m = v.match(/^([\d,]+)(.*)$/); const end = +m[1].replace(/,/g, ''); const [n, setN] = useState(0)
  useEffect(() => { let f; const s = performance.now(); const tick = (now) => { const p = Math.min((now - s) / 1400, 1); setN(Math.round(end * (1 - Math.pow(1 - p, 3)))); if (p < 1) f = requestAnimationFrame(tick) }; f = requestAnimationFrame(tick); return () => cancelAnimationFrame(f) }, [end])
  return <>{n.toLocaleString('en-US')}{m[2]}</>
}

function Header({ lang, setLang, dark, setDark, open }) {
  const t = useT(); const { pathname } = useLocation(); const [menu, setMenu] = useState(false); const [act, setAct] = useState('hero')
  const { user, isAuthenticated, logout } = useAuth()
  const [userDropdown, setUserDropdown] = useState(false)
  const nav = useNavigate()

  useEffect(() => {
    const f = () => { let cur = 'hero'; for (const [id] of D.nav) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= 150) cur = id } setAct(cur) }
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [pathname])

  useEffect(() => {
    setUserDropdown(false)
    setMenu(false)
  }, [pathname])

  return (
    <>
      <div className="promo"><span>🎉 {t(D.ui.promo)}</span> <a href="#pricing">{t(D.ui.promoCta)}</a></div>
      <header className="hdr">
        <div className="wrap">
          <div className="hdr-in">
            <a href="/#hero" className="brand">
              <span className="mark"><Logo /></span>
              <span className="brand-txt">
                <b dir="ltr">Smart Fitness <i>&amp; Nutrition</i></b>
                <small>{t(D.ui.brandSub)}</small>
              </span>
            </a>
            <nav className="nav">
              {D.nav.map(([id, l]) => <a key={id} href={'#' + id} className={pathname === '/' && act === id ? 'on' : ''}>{t(l)}</a>)}
            </nav>
            <div className="acts">
              <button className="ib" onClick={() => setDark(!dark)} aria-label="Theme">{dark ? <Sun size={15} /> : <Moon size={15} />}</button>
              <button className="ib" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="Language" title={lang === 'ar' ? 'English' : 'العربية'}><Globe size={15} /></button>

              {isAuthenticated ? (
                <div className="user-nav-wrap hide-s">
                  <button
                    type="button"
                    className="user-pill"
                    onClick={() => setUserDropdown(!userDropdown)}
                    aria-expanded={userDropdown}
                  >
                    <span className="user-avatar-sm">
                      {user?.firstName?.[0] || user?.userName?.[0] || 'U'}
                    </span>
                    <span className="user-name-sm">
                      {user?.firstName || user?.userName || 'User'}
                    </span>
                  </button>
                  {userDropdown && (
                    <div className="user-menu-dropdown">
                      <div className="user-menu-head">
                        <b>{user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : (user?.userName || 'User')}</b>
                        <small>{user?.email}</small>
                      </div>
                      <Link to="/profile" onClick={() => setUserDropdown(false)}>
                        <UserIcon size={14} />
                        <span>{t(D.auth.myProfile)}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          setUserDropdown(false);
                          await logout();
                          nav('/', { replace: true });
                        }}
                      >
                        <LogOut size={14} />
                        <span>{t(D.auth.logoutBtn)}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link to="/login" className="btn ghost xs hide-s">{t(D.ui.login)}</Link>
                  <Link to="/register" className="btn accent xs hide-s">{t(D.ui.signup)}</Link>
                </>
              )}

              <button className="ib menu" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X size={18} /> : <Menu size={18} />}</button>
            </div>
          </div>
        </div>
        {menu && (
          <div className="drawer">
            {D.nav.map(([id, l]) => <a key={id} href={'#' + id} onClick={() => setMenu(false)}>{t(l)}</a>)}
            <div className="drawer-b">
              {isAuthenticated ? (
                <>
                  <Link to="/profile" className="btn ghost sm" onClick={() => setMenu(false)}>{t(D.auth.myProfile)}</Link>
                  <button className="btn accent sm" onClick={async () => { setMenu(false); await logout(); nav('/', { replace: true }); }}>{t(D.auth.logoutBtn)}</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn ghost sm" onClick={() => setMenu(false)}>{t(D.ui.login)}</Link>
                  <Link to="/register" className="btn accent sm" onClick={() => setMenu(false)}>{t(D.ui.signup)}</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  )
}

function Hero({ open }) {
  const t = useT(); const h = D.hero; const lang = useContext(Ctx)
  const av = lang === 'ar' ? ['ع', 'س', 'م', 'أ'] : ['A', 'S', 'M', 'O']
  return (
    <section id="hero" className="hero-s">
      <div className="wrap hero">
        <div className="hero-copy">
          <span className="chip line"><Leaf size={14} />{t(h.badge)}</span>
          <h1>{t(h.title[0])} <em className="ac">{t(h.title[1])}</em></h1>
          <p>{t(h.desc)}</p>
          <div className="row">
            <button className="btn accent lg" onClick={() => open('signup')}>{t(D.ui.cta1)}</button>
            <a className="btn ghost lg" href="#about">{t(D.ui.cta2)}</a>
          </div>
          <div className="proof">
            <span className="avs">{av.map((c) => <i key={c}>{c}</i>)}</span>
            <div><span className="stars">{[...Array(5)].map((_, j) => <Star key={j} size={16} fill="currentColor" />)}</span><small>{t(h.rating)}</small></div>
          </div>
        </div>
        <div className="stage">
          <div className="app">
            <div className="app-top"><b>{t(h.plan)}</b><span className="live">LIVE<i /></span></div>
            <div className="app-row">
              <div className="ring"><svg viewBox="0 0 120 120"><circle className="bg" cx="60" cy="60" r="52" /><circle className="fg" cx="60" cy="60" r="52" pathLength="100" /></svg><div><b>1,420</b><span>/ 2,100 kcal</span></div></div>
              <div className="macros">{[[h.protein, '125 / 160 g', 78, 'var(--leaf-d)'], [h.carbs, '140 / 220 g', 64, 'var(--terra)'], [h.fat, '29 / 55 g', 52, 'var(--spring)']].map(([n, v, w, c]) => (
                <div key={v}><p><span>{t(n)}</span><b dir="ltr">{v}</b></p><div className="bar"><i style={{ width: w + '%', background: c }} /></div></div>))}</div>
            </div>
            <div className="wk"><span className="wk-i"><Dumbbell size={20} /></span><div><b>{t(h.wk)}</b><small>{t(h.wkS)}</small></div></div>
          </div>
          <div className="seal"><span><UserCheck size={20} /></span><div><b>{t(h.seal)}</b><small>{t(h.sealS)}</small></div></div>
        </div>
      </div>
      <div className="wrap"><div className="strip">{h.stats.map(([v, l]) => <div key={v}><b><Count v={v} /></b><span>{t(l)}</span></div>)}</div></div>
    </section>
  )
}

function About() {
  const t = useT(); const a = D.about; const s = D.hero.stats
  return (
    <section id="about" className="sec about-s">
      <div className="wrap about-grid">
        <div className="about-visual">
          <div className="about-blob" />
          <img className="about-img a-main" src={img('1571019614242-c5c5dee9f50b', 900)} alt="" loading="lazy" />
          <img className="about-img a-side" src={img('1490645935967-10de6ba17061', 600)} alt="" loading="lazy" />
          <div className="about-float"><b>{s[3][0]}</b><span>{t(s[3][1])}</span></div>
        </div>
        <div className="about-copy">
          <span className="eyebrow">{t(D.nav[1][1])}</span>
          <h2><Rich s={t(a.title)} /></h2>
          <p className="muted">{t(a.desc)}</p>
          <div className="about-facts">{a.items.map((i, k) => (
            <article key={k}><span>0{k + 1}</span><p>{t(i)}</p></article>
          ))}</div>
          <div className="about-mini">{s.slice(0, 3).map(([v, l]) => <div key={v}><b>{v}</b><small>{t(l)}</small></div>)}</div>
        </div>
      </div>
    </section>
  )
}

function DeckPair({ first, second, middle }) {
  return (
    <div className="feat-hl-pair">
      <div className="feat-hl-cell">
        <span>{first.label}</span>
        <b>{first.value}</b>
        {first.meta && <small>{first.meta}</small>}
      </div>
      <span className="feat-hl-mid" aria-hidden="true">{middle}</span>
      <div className="feat-hl-cell">
        <span>{second.label}</span>
        <b>{second.value}</b>
        {second.meta && <small>{second.meta}</small>}
      </div>
    </div>
  )
}

function DeckHighlight({ k, t, mealIdx, setMealIdx, active }) {
  const ui = D.featDeck.ui

  if (k === 0) {
    const meal = D.featWidgets.meals[mealIdx]
    const swap = D.featWidgets.meals[mealIdx === 0 ? 1 : 0]
    return (
      <div className="feat-hl">
        <DeckPair
          first={{ label: t(ui.currentMeal), value: t(meal.name), meta: `${meal.cal} kcal` }}
          second={{ label: t(ui.smartSwap), value: t(swap.name), meta: `${swap.cal} kcal` }}
          middle={(
            <button
              type="button"
              className="feat-hl-swap"
              tabIndex={active ? 0 : -1}
              onClick={(event) => { event.stopPropagation(); setMealIdx(mealIdx === 0 ? 1 : 0) }}
              aria-label={t(ui.swapMeal)}
            >
              <ArrowLeftRight size={16} />
            </button>
          )}
        />
      </div>
    )
  }

  if (k === 1) {
    const coach = D.featWidgets.coach
    return (
      <div className="feat-hl">
        <DeckPair
          first={{ label: t(ui.aiDraft), value: t(ui.planReady) }}
          second={{ label: t(ui.humanApproval), value: t(coach.name) }}
          middle={<ArrowLeftRight size={16} />}
        />
      </div>
    )
  }

  if (k === 2) {
    const acwr = D.featWidgets.acwr
    return (
      <div className="feat-hl">
        <div className="feat-hl-points">
          <div className="feat-hl-point">
            <span>{t(acwr.label)}</span>
            <b dir="ltr">{acwr.val}</b>
          </div>
          <div className="feat-hl-point">
            <span>{t(ui.safeZone)}</span>
            <b dir="ltr">0.8 – 1.3</b>
          </div>
        </div>
      </div>
    )
  }

  if (k === 3) {
    return (
      <div className="feat-hl">
        <DeckPair
          first={{ label: t(ui.detected), value: t(ui.specialCase) }}
          second={{ label: t(ui.action), value: t(ui.medicalReview) }}
          middle={<ArrowLeftRight size={16} />}
        />
      </div>
    )
  }

  if (k === 4) {
    return (
      <div className="feat-hl">
        <DeckPair
          first={{ label: t(ui.scheduled), value: t(ui.cable) }}
          second={{ label: t(ui.alternative), value: t(ui.alternativeValue) }}
          middle={<ArrowLeftRight size={16} />}
        />
      </div>
    )
  }

  const record = D.featWidgets.record
  return (
    <div className="feat-hl">
      <div className="feat-hl-points">
        {[record.metrics[0], record.metrics[2]].map(([label, value, status]) => (
          <div className="feat-hl-point" key={value}>
            <span>{t(label)}</span>
            <b>{value}</b>
            <small>{t(status)}</small>
          </div>
        ))}
      </div>
    </div>
  )
}

function Features() {
  const t = useT()
  const lang = useContext(Ctx)
  const total = D.features.length
  const ui = D.featDeck.ui
  const [mealIdx, setMealIdx] = useState(0)
  const [active, setActive] = useState(0)
  const [leaving, setLeaving] = useState(null)
  const [announce, setAnnounce] = useState('')
  const firstAnnounce = useRef(true)
  const touchX = useRef(null)
  const swiped = useRef(false)

  const go = (delta) => {
    setLeaving(active)
    setActive((previous) => (previous + delta + total) % total)
  }

  const goTo = (index) => {
    if (index === active) return
    setLeaving(active)
    setActive(index)
  }

  const next = () => go(1)
  const previous = () => go(-1)

  useEffect(() => {
    if (leaving === null) return undefined
    const id = setTimeout(() => setLeaving(null), 420)
    return () => clearTimeout(id)
  }, [leaving])

  useEffect(() => {
    if (firstAnnounce.current) {
      firstAnnounce.current = false
      return
    }
    const title = t(D.features[active][1])
    setAnnounce(
      t(ui.announce)
        .replace('%1', String(active + 1))
        .replace('%2', String(total))
        .replace('%3', title),
    )
  }, [active, lang])

  const onKeyDown = (event) => {
    const nextKey = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'
    const previousKey = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === nextKey) { event.preventDefault(); next() }
    else if (event.key === previousKey) { event.preventDefault(); previous() }
  }

  const onTouchStart = (event) => {
    swiped.current = false
    touchX.current = event.touches[0]?.clientX ?? null
  }

  const onTouchEnd = (event) => {
    if (touchX.current === null) return
    const delta = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
    touchX.current = null
    if (Math.abs(delta) < 42) return
    swiped.current = true
    setTimeout(() => { swiped.current = false }, 350)
    const isNext = lang === 'ar' ? delta > 0 : delta < 0
    if (isNext) next()
    else previous()
  }

  const onCardClick = () => {
    if (swiped.current) {
      swiped.current = false
      return
    }
    next()
  }

  const footers = [
    t(D.featWidgets.mifflinNote),
    t(D.featWidgets.coach.role),
    t(D.featWidgets.acwr.note),
    t(D.featWidgets.safety.items[0]),
    t(ui.compatible),
    t(D.featWidgets.record.badges[0]),
  ]

  return (
    <section id="features" className="sec feat-s">
      <div className="wrap feat-deck-wrap">
        <header className="feat-deck-intro">
          <span className="eyebrow">{t(D.eyebrows.features)}</span>
          <h2><Rich s={t(D.heads.features[0])} /></h2>
          <p className="feat-deck-lead">{t(D.heads.features[1])}</p>
          <p className="feat-deck-hint">{t(ui.intro)}</p>
        </header>

        <div
          className="feat-deck"
          role="region"
          aria-label={t(ui.deckLabel)}
          onKeyDown={onKeyDown}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => { touchX.current = null }}
        >
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announce}</p>

          <div className="feat-deck-stack">
            {D.features.map(([ic, title, description], index) => {
              const Ico = IC[ic]
              const card = D.featDeck.cards[index]
              const offset = (index - active + total) % total
              const isActive = index === active
              const position = isActive
                ? 'is-active'
                : index === leaving
                  ? 'is-leaving'
                  : offset === 1
                    ? 'is-behind-1'
                    : offset === 2
                      ? 'is-behind-2'
                      : 'is-hidden'
              const cardLabel = t(ui.cardOf)
                .replace('%1', String(index + 1))
                .replace('%2', String(total))

              return (
                <article
                  key={index}
                  className={`feat-deck-card ${position}`}
                  aria-hidden={!isActive}
                  aria-label={isActive ? `${cardLabel}: ${t(title)}` : undefined}
                  tabIndex={isActive ? 0 : -1}
                  onClick={isActive ? onCardClick : undefined}
                  onKeyDown={(event) => {
                    if (!isActive || event.target !== event.currentTarget) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      next()
                    }
                  }}
                >
                  <header className="feat-deck-head">
                    <div className="feat-deck-ident">
                      <span className="feat-deck-icon"><Ico size={20} /></span>
                      <div className="feat-deck-heading">
                        <span className="feat-deck-meta">
                          {t(ui.pillar)} {String(index + 1).padStart(2, '0')} · {t(card.group)}
                        </span>
                        <h3>{t(title)}</h3>
                      </div>
                    </div>
                    <span className="feat-deck-badge">{t(card.badge)}</span>
                  </header>

                  <span className="feat-deck-rule" aria-hidden="true" />
                  <p className="feat-deck-desc">{t(description)}</p>

                  <DeckHighlight
                    k={index}
                    t={t}
                    mealIdx={mealIdx}
                    setMealIdx={setMealIdx}
                    active={isActive}
                  />

                  <footer className="feat-deck-foot">
                    <span className="feat-deck-foot-meta">
                      <CheckCircle2 size={14} />
                      <span>{footers[index]}</span>
                    </span>
                    <span className="feat-deck-go" aria-hidden="true">
                      {t(ui.click)}
                      <ArrowRight size={15} className="flip" />
                    </span>
                  </footer>
                </article>
              )
            })}
          </div>

          <div className="feat-deck-controls">
            <span className="feat-deck-counter" dir="ltr" aria-hidden="true">
              {String(active + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>

            <div className="feat-deck-dots" role="group" aria-label={t(ui.progress)}>
              {D.features.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  className={'feat-deck-dot' + (index === active ? ' is-on' : '')}
                  onClick={() => goTo(index)}
                  aria-label={t(ui.goTo).replace('%1', String(index + 1))}
                  aria-current={index === active ? 'true' : undefined}
                >
                  <span />
                </button>
              ))}
            </div>

            <div className="feat-deck-actions">
              <button
                type="button"
                className="feat-deck-round"
                onClick={previous}
                aria-label={t(ui.previous)}
              >
                <ChevronLeft size={18} className="flip" />
              </button>
              <button type="button" className="feat-deck-next" onClick={next}>
                {t(ui.nextCard)}
                <ArrowRight size={17} className="flip" />
              </button>
              <button
                type="button"
                className="feat-deck-round"
                onClick={next}
                aria-label={t(ui.next)}
              >
                <ArrowRight size={18} className="flip" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}


function Services() {
  const t = useT(); const [i, setI] = useState(0); const s = D.services[i]; const Ico = IC[s.icon]
  return (
    <section id="services" className="sec svc-s"><div className="wrap"><Head k="services" />
      <div className="svc-stage">
        <div className="svc-rail" role="tablist">{D.services.map((x, k) => { const I = IC[x.icon]; return (
          <button key={k} role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>
            <span className="svc-n">0{k + 1}</span><span className="svc-ic"><I size={16} /></span>{t(x.tab)}
          </button>) })}</div>
        <div className="svc-show" key={i}>
          <img src={img(s.img, 1200)} alt="" />
          <div className="svc-glass">
            <span className="chip">{t(D.badges[i])}</span>
            <span className="glyph"><Ico size={22} /></span>
            <h3>{t(s.title)}</h3>
            <p>{t(s.desc)}</p>
            <ul>{s.list.map((l, k) => <li key={k}><Check size={16} />{t(l)}</li>)}</ul>
            <a className="btn accent" href="#pricing">{t(s.cta)}</a>
          </div>
        </div>
      </div>
    </div></section>
  )
}

function How() {
  const t = useT()
  return (
    <section id="how" className="sec how-s"><div className="wrap"><Head k="how" />
      <ol className="how-path">{D.steps.map(([ti, de], k) => { const Ico = STEP_IC[k]; return (
        <li key={k}>
          <span className="how-node"><i>0{k + 1}</i></span>
          <div className="how-card"><span className="glyph"><Ico size={20} /></span><h3>{t(ti)}</h3><p>{t(de)}</p></div>
        </li>) })}</ol>
    </div></section>
  )
}

function Pricing({ open }) {
  const t = useT(); const [yr, setYr] = useState(false); const [sel, setSel] = useState(1)
  const price = (p) => yr ? Math.round(p * 12 * 0.8) : p
  const cur = t(['ج.م', 'EGP']); const per = yr ? t(['/ سنوياً', '/ year']) : t(['/ شهرياً', '/ month'])
  return (
    <section id="pricing" className="sec price-s"><div className="wrap"><Head k="pricing" />
      <div className="price-toggle"><div className="switch"><button className={!yr ? 'on' : ''} onClick={() => setYr(false)}>{t(D.ui.monthly)}</button><button className={yr ? 'on' : ''} onClick={() => setYr(true)}>{t(D.ui.yearly)}</button></div></div>
      <div className="plans">{D.plans.map((p, k) => (
        <article key={k} className={'plan' + (p.hot ? ' hot' : '') + (sel === k ? ' sel' : '')} onClick={() => setSel(k)}>
          {p.hot && <span className="badge">{t(D.ui.popular)}</span>}
          {yr && p.p && <span className="save">-20%</span>}
          <h3>{t(p.n)}</h3><p className="muted">{t(p.d)}</p>
          <div className="price">{p.p ? <><b>{price(p.p)}</b> <span>{cur} {per}</span></> : <b>{t(p.free)}</b>}</div>
          <ul>{p.f.map((f, j) => <li key={j}><span className="plan-check"><Check size={13} strokeWidth={3} /></span>{t(f)}</li>)}</ul>
          {p.link ? <a className="btn ghost" href="#contact" onClick={(e) => e.stopPropagation()}>{t(p.b)}</a> : <button className={'btn ' + (p.hot ? 'accent' : 'ghost')} onClick={(e) => { e.stopPropagation(); open('signup') }}>{t(p.b)}</button>}
        </article>))}</div>
    </div></section>
  )
}

function Gallery() {
  const t = useT()
  const lang = useContext(Ctx)
  const trackRef = useRef(null)
  const [lb, setLb] = useState(null)
  const [nav, setNav] = useState({ start: true, end: false, progress: 0 })
  const go = (n) => setLb((x) => (x + n + D.gallery.length) % D.gallery.length)
  const previousLabel = t(D.galleryUi.previous)
  const nextLabel = t(D.galleryUi.next)

  useEffect(() => {
    const el = trackRef.current
    if (!el) return undefined
    const sync = () => {
      const max = Math.max(0, el.scrollWidth - el.clientWidth)
      const pos = Math.min(max, Math.max(0, Math.abs(el.scrollLeft)))
      const progress = max > 0 ? pos / max : 0
      setNav((prev) => {
        const start = pos <= 2
        const end = max - pos <= 2
        if (prev.start === start && prev.end === end && Math.abs(prev.progress - progress) < 0.002) return prev
        return { start, end, progress }
      })
    }
    sync()
    el.addEventListener('scroll', sync, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync)
    observer?.observe(el)
    addEventListener('resize', sync)

    const onWheel = (event) => {
      const horizontal = event.shiftKey ? event.deltaY : event.deltaX
      if (!horizontal || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return
      if (el.scrollWidth <= el.clientWidth) return
      event.preventDefault()
      el.scrollBy({ left: horizontal, behavior: 'auto' })
    }
    el.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('scroll', sync)
      observer?.disconnect()
      removeEventListener('resize', sync)
      el.removeEventListener('wheel', onWheel)
    }
  }, [lang])

  useEffect(() => {
    const el = trackRef.current
    if (el) el.scrollLeft = 0
  }, [lang])

  useEffect(() => {
    if (lb === null) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event) => {
      if (event.key === 'Escape') { setLb(null); return }
      const nextKey = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'
      const prevKey = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'
      if (event.key === nextKey) { event.preventDefault(); go(1) }
      else if (event.key === prevKey) { event.preventDefault(); go(-1) }
    }
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [lb, lang])

  const move = (direction) => {
    const el = trackRef.current
    if (!el) return
    const card = el.querySelector('.gal-card')
    const gap = parseFloat(getComputedStyle(el).columnGap || getComputedStyle(el).gap) || 18
    const width = card?.getBoundingClientRect().width || el.clientWidth / 3
    const sign = direction === 'next' ? (lang === 'ar' ? -1 : 1) : (lang === 'ar' ? 1 : -1)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: sign * (width + gap), behavior: reduced ? 'auto' : 'smooth' })
  }

  const onKeyDown = (event) => {
    const nextKey = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === nextKey) { event.preventDefault(); move('next') }
    else if (event.key === prevKey) { event.preventDefault(); move('prev') }
  }

  return (
    <section id="gallery" className="sec gal-s"><div className="wrap"><Head k="gallery" />
      <div
        className="gal-track"
        ref={trackRef}
        role="region"
        aria-label={t(D.galleryUi.strip)}
        tabIndex="0"
        onKeyDown={onKeyDown}
      >
        {D.gallery.map((image, k) => {
          const meta = D.galleryMeta[k]
          return (
            <article className="gal-card" key={k}>
              <button
                type="button"
                className="gal-card-btn"
                onClick={() => setLb(k)}
                aria-label={t(D.galleryUi.view).replace('%1', t(meta.title))}
              >
                <span className="gal-card-media">
                  <img
                    src={img(image, 760)}
                    alt={t(meta.title)}
                    loading="lazy"
                    width="640"
                    height="480"
                    decoding="async"
                  />
                </span>
                <span className="gal-card-body">
                  <span className="gal-card-title">{t(meta.title)}</span>
                  <span className="gal-card-meta">{t(meta.meta)}</span>
                </span>
              </button>
            </article>
          )
        })}
      </div>

      <div className="gal-nav">
        <button
          type="button"
          className="gal-arrow"
          onClick={() => move('prev')}
          disabled={nav.start}
          aria-label={previousLabel}
        >
          <ChevronLeft size={20} />
        </button>
        <div className="gal-progress" aria-hidden="true">
          <i style={{ width: `${Math.round(nav.progress * 100)}%` }} />
        </div>
        <button
          type="button"
          className="gal-arrow"
          onClick={() => move('next')}
          disabled={nav.end}
          aria-label={nextLabel}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {lb !== null && (
        <div
          className="lb"
          role="dialog"
          aria-modal="true"
          aria-label={t(D.galleryUi.viewer)}
          onClick={() => setLb(null)}
        >
          <button
            type="button"
            className="x"
            aria-label={t(D.ui.close)}
            autoFocus
            onClick={(event) => { event.stopPropagation(); setLb(null) }}
          >
            <X size={26} />
          </button>
          <button
            type="button"
            className="nv l"
            aria-label={previousLabel}
            onClick={(event) => { event.stopPropagation(); go(-1) }}
          >
            <ChevronLeft size={30} />
          </button>
          <img
            src={img(D.gallery[lb], 1400)}
            alt={t(D.galleryMeta[lb].title)}
            width="1400"
            height="1050"
            onClick={(event) => event.stopPropagation()}
          />
          <button
            type="button"
            className="nv r"
            aria-label={nextLabel}
            onClick={(event) => { event.stopPropagation(); go(1) }}
          >
            <ChevronRight size={30} />
          </button>
          <span className="cnt" dir="ltr">{lb + 1} / {D.gallery.length}</span>
        </div>
      )}
    </div></section>
  )
}

function Testimonials() {
  const t = useT(); const lang = useContext(Ctx)
  const trackRef = useRef(null); const xRef = useRef(0); const pausedRef = useRef(false); const resumeRef = useRef(0)
  const cards = [...D.testi, ...D.testi]
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    xRef.current = -1
    let id
    const step = () => {
      const el = trackRef.current
      if (el && !reduce) {
        const half = el.scrollWidth / 2
        if (half > 1 && !pausedRef.current) {
          xRef.current += lang === 'ar' ? 0.45 : -0.45
          if (xRef.current <= -half) xRef.current += half
          if (xRef.current >= 0) xRef.current -= half
        }
        el.style.transform = `translate3d(${xRef.current}px,0,0)`
      }
      id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [lang])
  const pauseTemp = () => {
    pausedRef.current = true
    clearTimeout(resumeRef.current)
    resumeRef.current = setTimeout(() => { pausedRef.current = false }, 2800)
  }
  const nudge = (dir) => {
    const el = trackRef.current
    if (!el) return
    const card = el.querySelector('.t-card')
    const w = (card?.getBoundingClientRect().width || 340) + 18
    const half = el.scrollWidth / 2
    xRef.current += dir * w
    if (xRef.current <= -half) xRef.current += half
    if (xRef.current >= 0) xRef.current -= half
    el.style.transform = `translate3d(${xRef.current}px,0,0)`
    pauseTemp()
  }
  return (
    <section id="testimonials" className="sec testi-s"><div className="wrap"><Head k="testi" /></div>
      <div className="t-marq" dir="ltr" onMouseEnter={() => { pausedRef.current = true }} onMouseLeave={() => { pausedRef.current = false }}>
        <div className="t-track" ref={trackRef}>{cards.map(([ph, m, tx, n, r], k) => (
          <figure key={k} className="t-card">
            <Quote className="qi" size={32} />
            <div className="t-top">
              <img src={img(ph, 160)} alt="" />
              <div><b>{t(n)}</b><small>{t(r)}</small></div>
            </div>
            <blockquote>{t(tx)}</blockquote>
            <div className="t-bot">
              <span className="stars">{[...Array(5)].map((_, j) => <Star key={j} size={13} fill="currentColor" />)}</span>
              <em>{t(m)}</em>
            </div>
          </figure>))}</div>
      </div>
      <div className="t-nav" dir="ltr">
        <button type="button" className="t-arrow" aria-label={t(['السابق', 'Previous'])} onClick={() => nudge(1)}><ChevronLeft size={20} /></button>
        <button type="button" className="t-arrow" aria-label={t(['التالي', 'Next'])} onClick={() => nudge(-1)}><ChevronRight size={20} /></button>
      </div>
      <div className="marquee" dir="ltr"><div>{[...D.partners, ...D.partners].map((p, k) => <span key={k}><Dumbbell size={16} />{p}</span>)}</div></div>
    </section>
  )
}

function Blog() {
  const t = useT(); const lang = useContext(Ctx)
  const [front, setFront] = useState(0)
  const [leaving, setLeaving] = useState(null)
  const [exitDir, setExitDir] = useState(1)
  const [snap, setSnap] = useState(false)
  const busy = useRef(false)
  const swipe = useRef({ x: 0, y: 0, on: false, horizontal: false, captured: false })
  const swiped = useRef(false)
  const timer = useRef(null)
  const swipeTimer = useRef(null)
  const frames = useRef([])

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
    if (swipeTimer.current) clearTimeout(swipeTimer.current)
    frames.current.forEach(cancelAnimationFrame)
  }, [])

  const counter = t(D.blogUi.counter).replace('%1', front + 1).replace('%2', D.blog.length)
  const announcement = t(D.blogUi.announce).replace('%1', counter).replace('%2', t(D.blog[front].t))

  const move = (target, direction) => {
    if (busy.current || target === front) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setSnap(true); setFront(target)
      frames.current.push(requestAnimationFrame(() => setSnap(false)))
      return
    }
    busy.current = true
    setExitDir(direction)
    setLeaving(front)
    setFront(target)
    timer.current = setTimeout(() => {
      setSnap(true)
      setLeaving(null)
      busy.current = false
      frames.current.push(requestAnimationFrame(() => setSnap(false)))
    }, 400)
  }

  const step = (n) => {
    const target = (front + n + D.blog.length) % D.blog.length
    move(target, n === 1 ? 1 : -1)
  }

  const jump = (target) => {
    const forward = (target - front + D.blog.length) % D.blog.length
    move(target, forward === D.blog.length - 1 ? -1 : 1)
  }

  const onKey = (e) => {
    const nextKey = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'
    if (e.key === nextKey) { e.preventDefault(); step(1) }
    else if (e.key === prevKey) { e.preventDefault(); step(-1) }
    else if (e.key === 'Home') { e.preventDefault(); jump(0) }
    else if (e.key === 'End') { e.preventDefault(); jump(D.blog.length - 1) }
  }

  const onDown = (e) => {
    if (e.button && e.button !== 0) return
    swipe.current = { x: e.clientX, y: e.clientY, on: true, horizontal: false, captured: false }
  }
  const onMove = (e) => {
    const s = swipe.current
    if (!s.on) return
    const dx = e.clientX - s.x; const dy = e.clientY - s.y
    if (!s.horizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      s.horizontal = true
      try { e.currentTarget.setPointerCapture(e.pointerId); s.captured = true } catch { /* pointer capture is best-effort */ }
    }
    if (s.horizontal && e.cancelable) e.preventDefault()
  }
  const onUp = (e) => {
    const s = swipe.current
    if (!s.on) return
    const dx = e.clientX - s.x
    s.on = false
    if (s.captured) {
      try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* pointer capture is best-effort */ }
      s.captured = false
    }
    if (s.horizontal && Math.abs(dx) >= 50) {
      swiped.current = true
      const towardStart = lang === 'ar' ? dx > 0 : dx < 0
      step(towardStart ? 1 : -1)
      swipeTimer.current = setTimeout(() => { swiped.current = false }, 80)
    }
  }
  const onCancel = () => { swipe.current.on = false }

  return (
    <section id="blog" className="sec blog-s"><div className="wrap"><Head k="blog" />
      <div className={'blog-carousel' + (snap ? ' is-snap' : '')} role="region" aria-roledescription="carousel" aria-label={t(D.blogUi.carousel)} tabIndex={0} onKeyDown={onKey}>
        <div className="blog-deck">
          {D.blog.map((b, k) => {
            const layer = (k - front + D.blog.length) % D.blog.length
            const isFront = layer === 0
            const cls = ['blog-slide' + (isFront ? ' is-front' : '') + (layer > 2 ? ' is-hidden' : '')]
            if (leaving === k) cls.push(exitDir === 1 ? ' is-exit-start' : ' is-exit-end')
            return (
              <article
                key={k}
                className={cls.join('')}
                data-layer={layer > 2 ? 'hidden' : layer}
                aria-hidden={!isFront}
                inert={isFront ? undefined : ''}
                onPointerDown={isFront ? onDown : undefined}
                onPointerMove={isFront ? onMove : undefined}
                onPointerUp={isFront ? onUp : undefined}
                onPointerCancel={isFront ? onCancel : undefined}
                onDragStart={(e) => e.preventDefault()}
              >
                <img className="blog-slide-media" src={img(b.img, 1000)} alt="" loading="lazy" draggable="false" />
                <div className="blog-slide-body">
                  <div className="meta"><span className="chip">{t(b.cat)}</span><small>{b.min} {t(D.ui.min)}</small></div>
                  <h3>{t(b.t)}</h3>
                  <p>{t(b.d)}</p>
                  <a
                    className="more"
                    href={'/blog/' + k}
                    tabIndex={isFront ? undefined : -1}
                    onClick={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false } }}
                  >
                    {t(D.ui.read)}<ArrowUpRight size={16} className={lang === 'ar' ? 'flip' : undefined} />
                  </a>
                </div>
              </article>
            )
          })}
        </div>
        <div className="blog-controls">
          <button type="button" className="blog-arrow" aria-label={t(D.blogUi.prev)} onClick={() => step(-1)}>
            <ChevronLeft size={20} className={lang === 'ar' ? 'flip' : undefined} />
          </button>
          <span className="blog-count" aria-hidden="true">{counter}</span>
          <button type="button" className="blog-arrow" aria-label={t(D.blogUi.next)} onClick={() => step(1)}>
            <ChevronRight size={20} className={lang === 'ar' ? 'flip' : undefined} />
          </button>
        </div>
        <div className="blog-dots" role="group" aria-label={t(D.blogUi.dots)}>
          {D.blog.map((b, k) => {
            const isCurrent = front === k
            const label = t(D.blogUi.goTo).replace('%1', k + 1) + (isCurrent ? ' — ' + t(D.blogUi.current) : '')
            return <button key={k} type="button" className="blog-dot" aria-label={label} aria-current={isCurrent ? 'true' : undefined} onClick={() => jump(k)} />
          })}
        </div>
        <div className="blog-live" aria-live="polite" aria-atomic="true">{announcement}</div>
      </div>
    </div></section>
  )
}

const BannerTrendIcon = ({ size = 24, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
    <path d="M3 20h18" />
    <path d="M5 20v-5" />
    <path d="M10 20V9" />
    <path d="M15 20v-7" />
    <path d="M20 20V4" />
    <path d="m4 9 5-4 4 3 7-6" />
  </svg>
)

const AppStoreGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
  </svg>
)

const GooglePlayGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path fill="#4285F4" d="M3.61 2.21a1.74 1.74 0 0 0-.38 1.12v17.34c0 .44.14.83.38 1.12l.06.06 9.72-9.72v-.22L3.67 2.15l-.06.06Z" />
    <path fill="#0F9D58" d="m16.4 15.46-3.01-3.01v-.22l3.01-3.01.07.04 3.57 2.03c1.02.58 1.02 1.52 0 2.1l-3.57 2.03-.07.04Z" />
    <path fill="#F4B400" d="m16.47 15.42-3.08-3.08-9.78 9.78c.34.36.89.4 1.51.05l11.35-6.75Z" />
    <path fill="#DB4437" d="M16.47 8.58 5.12 1.83c-.62-.35-1.17-.31-1.51.05l9.78 9.78 3.08-3.08Z" />
  </svg>
)

function AppBanner() {
  const t = useT()
  const a = D.app
  const ui = a.ui
  const bannerRef = useRef(null)
  const [inView, setInView] = useState(false)
  const cardIcons = [Dumbbell, Salad, BannerTrendIcon]
  const tabIcons = [HomeIcon, Dumbbell, Salad, UserIcon]
  const titleParts = t(a.t).split('*')
  const titleLead = titleParts[0]
  const titleAccent = titleParts[1] || ''
  const heroSrc = img(D.gallery[2], 440).replace('&q=80', '&q=70') + '&fm=webp'

  useEffect(() => {
    const node = bannerRef.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setInView(true)
        observer.disconnect()
      }
    }, { threshold: 0.12 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <section className="sec flush app-banner-s">
      <div className="wrap banner-wrap">
        <div ref={bannerRef} className={'app-banner' + (inView ? ' is-in' : '')}>
          <svg className="banner-wave" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="banner-wave-fill" x1="600" y1="30" x2="600" y2="220" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--b-brand)" stopOpacity=".11" />
                <stop offset="1" stopColor="var(--b-brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 112C180 54 328 44 516 86C703 128 854 180 1004 156C1090 142 1156 119 1200 96V220H0V112Z" fill="url(#banner-wave-fill)" />
            <path d="M0 112C180 54 328 44 516 86C703 128 854 180 1004 156C1090 142 1156 119 1200 96" stroke="var(--b-brand)" strokeOpacity=".17" strokeWidth="1.5" />
          </svg>

          <div className="banner-copy">
            <span className="banner-badge" aria-hidden="true"><Dumbbell size={25} strokeWidth={1.8} /></span>
            <h2 className="banner-title">
              <span className="banner-title-line">{titleLead}</span>
              <span className="banner-title-line banner-title-accent">
                {titleAccent}
                <svg className="banner-swoosh" viewBox="0 0 320 18" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M4 12c65-9 129-10 312-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <path d="M30 16c70-6 137-7 276-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".35" />
                </svg>
              </span>
            </h2>
            <p className="banner-desc">{t(a.d)}</p>
            <div className="banner-actions">
              <a className="banner-store banner-store--apple" href="https://apps.apple.com/us/app/smart-fitness-nutrition/id0000000000" target="_blank" rel="noopener noreferrer" aria-label={t(ui.appleAria)}>
                <AppStoreGlyph />
                <span>{t(ui.apple)}</span>
              </a>
              <a className="banner-store banner-store--google" href="https://play.google.com/store/apps/details?id=com.sfne.smartfitness" target="_blank" rel="noopener noreferrer" aria-label={t(ui.googleAria)}>
                <GooglePlayGlyph />
                <span>{t(ui.google)}</span>
              </a>
            </div>
          </div>

          <div className="banner-visual" aria-hidden="true">
            <span className="banner-glow" />
            <svg className="banner-ring" viewBox="0 0 560 560" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="banner-ring-stroke" x1="84" y1="54" x2="476" y2="506" gradientUnits="userSpaceOnUse">
                  <stop stopColor="var(--b-brand)" stopOpacity="0" />
                  <stop offset=".28" stopColor="var(--b-brand)" stopOpacity=".95" />
                  <stop offset=".62" stopColor="var(--b-brand)" stopOpacity=".26" />
                  <stop offset="1" stopColor="var(--b-brand)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <circle cx="280" cy="280" r="236" stroke="url(#banner-ring-stroke)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="760 724" transform="rotate(-42 280 280)" />
              <circle cx="280" cy="280" r="252" stroke="var(--b-brand)" strokeOpacity=".07" strokeWidth="1.5" strokeDasharray="2 13" />
            </svg>

            <div className="banner-phone">
              <div className="banner-screen">
                <span className="banner-island" />
                <div className="banner-status">
                  <span>{t(ui.time)}</span>
                  <span className="banner-status-icons">
                    <svg width="17" height="12" viewBox="0 0 17 12" fill="none" aria-hidden="true">
                      <rect x="0" y="8" width="3" height="4" rx=".7" fill="currentColor" />
                      <rect x="4.5" y="6" width="3" height="6" rx=".7" fill="currentColor" />
                      <rect x="9" y="3.5" width="3" height="8.5" rx=".7" fill="currentColor" />
                      <rect x="13.5" y="1" width="3" height="11" rx=".7" fill="currentColor" />
                    </svg>
                    <svg width="15" height="12" viewBox="0 0 15 12" fill="none" aria-hidden="true">
                      <path d="M1 4.2a9.6 9.6 0 0 1 13 0M3.7 6.9a5.8 5.8 0 0 1 7.6 0M6.4 9.6a2.1 2.1 0 0 1 2.2 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                    <svg width="22" height="12" viewBox="0 0 22 12" fill="none" aria-hidden="true">
                      <rect x=".7" y=".7" width="18" height="10.6" rx="2.5" stroke="currentColor" strokeOpacity=".7" />
                      <rect x="2.7" y="2.7" width="13.6" height="6.6" rx="1.2" fill="currentColor" />
                      <path d="M20 3.7v4.6a2.4 2.4 0 0 0 0-4.6Z" fill="currentColor" fillOpacity=".7" />
                    </svg>
                  </span>
                </div>

                <div className="banner-app-head">
                  <div className="banner-app-brand">
                    <span className="banner-app-mark"><Logo /></span>
                    <span><b>{t(ui.brand)}</b><small>{t(ui.tagline)}</small></span>
                  </div>
                  <span className="banner-bell"><Bell size={15} /><i /></span>
                </div>

                <div className="banner-screen-hero">
                  <img src={heroSrc} alt="" width="440" height="520" loading="lazy" decoding="async" />
                  <div className="banner-screen-copy">
                    <h3><Rich s={t(ui.phoneTitle)} /></h3>
                    <span className="banner-screen-cta">{t(ui.phoneCta)}<ArrowUpRight size={14} /></span>
                  </div>
                </div>

                <div className="banner-tabs">
                  {ui.tabs.map((tab, index) => {
                    const Icon = tabIcons[index]
                    return <span key={index} className={'banner-tab' + (index === 0 ? ' is-active' : '')}><Icon size={17} /><span>{t(tab)}</span></span>
                  })}
                </div>
              </div>
            </div>

            <div className="banner-cards">
              {ui.cards.map((card, index) => {
                const Icon = cardIcons[index]
                return (
                  <div className="banner-float" style={{ '--i': index }} key={index}>
                    <div className="banner-float-inner">
                      <div className="banner-float-card">
                        <span className="banner-float-icon"><Icon size={23} strokeWidth={1.8} /></span>
                        <span className="banner-float-text"><b>{t(card.title)}</b><small>{t(card.sub)}</small></span>
                        <span className="banner-float-arrow"><ArrowUpRight size={14} /></span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="banner-stat">
              <span className="banner-stat-copy"><b>{t(ui.statValue)}</b><span>{t(ui.statLabel)}</span></span>
              <svg viewBox="0 0 72 34" width="72" height="34" aria-hidden="true">
                <defs>
                  <linearGradient id="banner-stat-fill" x1="0" y1="0" x2="0" y2="34" gradientUnits="userSpaceOnUse">
                    <stop stopColor="var(--b-accent)" stopOpacity=".28" />
                    <stop offset="1" stopColor="var(--b-accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M2 30 16 25 28 27 41 18 54 20 70 7V34H2Z" fill="url(#banner-stat-fill)" />
                <path d="M2 30 16 25 28 27 41 18 54 20 70 7" stroke="var(--b-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="70" cy="7" r="2.5" fill="var(--b-accent)" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Faq() {
  const t = useT(); const [cat, setCat] = useState('all'); const [o, setO] = useState(0)
  const keys = ['all', 'trainee', 'coach', 'gym']
  return (
    <section id="faq" className="sec faq-s"><div className="wrap"><Head k="faq" />
      <div className="tabs">{keys.map((k, j) => <button key={k} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{t(D.ui.faqTabs[j])}</button>)}</div>
      <div className="faq-list">
        {D.faq.map(([c, q, a], k) => (cat === 'all' || cat === c) && (
          <div key={k} className={'qa' + (o === k ? ' open' : '')}>
            <button onClick={() => setO(o === k ? -1 : k)} aria-expanded={o === k}><span><em className="rb">{t(D.ui.roleBadge[c])}</em>{t(q)}</span><Plus size={18} /></button>
            <div className="ans"><p>{t(a)}</p></div>
          </div>
        ))}
      </div>
    </div></section>
  )
}

function Contact() {
  const t = useT(); const c = D.contact; const [ok, setOk] = useState(false)
  return (
    <section id="contact" className="sec contact-s"><div className="wrap contact-grid two">
      <div><h2><Rich s={t(c.t)} /></h2><p className="muted">{t(c.d)}</p>
        <ul className="info"><li><MapPin size={20} />{t(c.loc)}</li><li><Mail size={20} /><span dir="ltr">info@sfne-fitai.com</span></li><li><Phone size={20} /><span dir="ltr">+20 100 000 0000</span></li></ul></div>
      <form className="box" onSubmit={(e) => { e.preventDefault(); setOk(true) }}>
        <label>{t(D.ui.name)}<input required /></label>
        <label>{t(D.ui.contactF)}<input required /></label>
        <label>{t(D.ui.msg)}<textarea required rows="4" /></label>
        <button className="btn primary">{t(D.ui.send)}</button>
        {ok && <p className="ok" role="status">{t(D.ui.sent)}</p>}
      </form>
    </div></section>
  )
}

function Footer() {
  const t = useT(); const c = D.contact
  return (
    <footer className="foot"><div className="wrap">
      <div className="foot-top">
        <div><a href="#hero" className="brand"><span className="mark"><Logo /></span><span className="brand-txt"><b dir="ltr">Smart Fitness <i>&amp; Nutrition</i></b><small>{t(D.ui.brandSub)}</small></span></a><p>{t(D.ui.footer)}</p></div>
        <div><h4>{t(D.ui.fQuick)}</h4><ul>{D.nav.slice(0, 6).map(([id, l]) => <li key={id}><a href={'#' + id}>{t(l)}</a></li>)}</ul></div>
        <div><h4>{t(D.ui.fServ)}</h4><ul>{D.services.map((s, k) => <li key={k}><a href="#services">{t(s.title)}</a></li>)}<li><a href="#testimonials">{t(D.nav[7][1])}</a></li></ul></div>
        <div><h4>{t(D.ui.fContact)}</h4><ul className="fc"><li><MapPin size={16} />{t(c.loc)}</li><li><Mail size={16} /><span dir="ltr">info@sfne-fitai.com</span></li><li><Phone size={16} /><span dir="ltr">+20 100 000 0000</span></li></ul></div>
      </div>
      <div className="foot-bot"><span>{t(D.ui.rights)}</span><span className="legal"><a href="#">{t(D.ui.privacy)}</a><a href="#">{t(D.ui.terms)}</a></span></div>
    </div></footer>
  )
}

function Modal({ mode, close }) {
  const t = useT(); const login = mode === 'login'; const [done, setDone] = useState(false)
  return (
    <div className="ov" onClick={close}><form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); setDone(true) }}>
      <div className="modal-h"><h3>{t(login ? D.ui.login : D.ui.signup)}</h3><button type="button" className="ib" onClick={close} aria-label="Close"><X size={18} /></button></div>
      {done ? <><p className="ok" role="status">{t(D.ui.ok)}</p><button type="button" className="btn primary" onClick={close}>{t(D.ui.close)}</button></> : <>
        {!login && <label>{t(D.ui.role)}<select>{D.ui.roles.map((r, k) => <option key={k}>{t(r)}</option>)}</select></label>}
        <label>{t(D.ui.email)}<input type="email" placeholder="user@example.com" required /></label>
        <label>{t(D.ui.pass)}<input type="password" required /></label>
        <button className="btn primary">{t(login ? D.ui.enter : D.ui.create)}</button></>}
    </form></div>
  )
}

function Home({ open }) {
  return <main><Hero open={open} /><About /><Features /><Services /><How /><Pricing open={open} /><Gallery /><Testimonials /><Blog /><AppBanner /><Faq /><Contact /></main>
}

function AuthLoading() {
  return (
    <div className="auth-page">
      <div className="wrap center">
        <span className="page-spinner" />
      </div>
    </div>
  )
}

function RequireAuth({ children }) {
  const { isAuthenticated, isLoading, sessionExpired } = useAuth()
  const location = useLocation()
  if (isLoading) return <AuthLoading />
  if (!isAuthenticated) {
    const lang = document.documentElement.lang || 'ar'
    const pair = sessionExpired ? D.auth.sessionExpiredMsg : D.auth.loginRequiredMsg
    return <Navigate to="/login" replace state={{ from: location, error: pair[lang === 'ar' ? 0 : 1] }} />
  }
  return children
}

function GuestOnly({ children }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <AuthLoading />
  if (isAuthenticated) return <Navigate to="/" replace />
  return children
}

function Shell() {
  const [lang, setLang] = useState('ar')
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const nav = useNavigate()
  const loc = useLocation()

  useEffect(() => {
    const r = document.documentElement
    r.lang = lang
    r.dir = lang === 'ar' ? 'rtl' : 'ltr'
    r.dataset.theme = dark ? 'dark' : 'light'
    document.title = 'Smart Fitness & Nutrition — ' + (lang === 'ar' ? 'منظومة اللياقة والتغذية الذكية' : 'Smart fitness ecosystem')
  }, [lang, dark])

  useEffect(() => {
    if (loc.hash) setTimeout(() => document.querySelector(loc.hash)?.scrollIntoView(), 60)
    else scrollTo(0, 0)
  }, [loc.pathname, loc.hash])

  const onClick = (e) => {
    const el = e.target.closest('a')
    if (!el || e.metaKey || e.ctrlKey || el.target) return
    const h = el.getAttribute('href') || ''
    if (h.startsWith('/')) {
      e.preventDefault()
      nav(h)
    } else if (h.length > 1 && h.startsWith('#') && loc.pathname !== '/') {
      e.preventDefault()
      nav('/' + h)
    }
  }

  const openAuth = (mode) => {
    if (mode === 'signup') nav('/register')
    else nav('/login')
  }

  return (
    <Ctx.Provider value={lang}>
      <AuthProvider modalOpener={openAuth}>
        <div onClick={onClick}>
          <Header lang={lang} setLang={setLang} dark={dark} setDark={setDark} open={openAuth} />
          <Routes>
            <Route path="/" element={<Home open={openAuth} />} />
            <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
            <Route path="/confirm-email" element={<ConfirmEmailPage />} />
            <Route path="/verify-email" element={<ConfirmEmailPage />} />
            <Route path="/auth/confirm-email" element={<ConfirmEmailPage />} />
            <Route path="/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
            <Route path="/reset-password" element={<GuestOnly><ResetPasswordPage /></GuestOnly>} />
            <Route path="/auth/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="/auth/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
            <Route path="/auth/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
            <Route path="/auth/reset-password" element={<GuestOnly><ResetPasswordPage /></GuestOnly>} />
            <Route path="/auth/google-callback" element={<GoogleCallbackPage />} />
            <Route path="/google-callback" element={<GoogleCallbackPage />} />
            <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
            <Route path="/account" element={<RequireAuth><ProfilePage /></RequireAuth>} />
            <Route path="/captain/apply" element={<GuestOnly><CaptainApplyPage /></GuestOnly>} />
            <Route path="/captain/status" element={<CaptainStatusPage />} />
            <Route path="/captain/my-application" element={<RequireAuth><CaptainMyApplicationPage /></RequireAuth>} />
            <Route path="/captain/resubmit/:id" element={<CaptainResubmitPage />} />
            <Route path="/blog/:id" element={<Article />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Footer />
        </div>
      </AuthProvider>
    </Ctx.Provider>
  )
}

export default function App() { return <BrowserRouter><Shell /></BrowserRouter> }
