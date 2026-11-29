import { useState, useEffect, useContext, useRef } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Link, Navigate } from 'react-router-dom'
import { Dumbbell, Leaf, Moon, Sun, Globe, Menu, X, Check, Star, ShieldCheck, HeartPulse, UserCheck, Salad, Building2, Utensils, Stethoscope, Plus, Mail, Phone, MapPin, ArrowUpRight, Droplets, ChevronLeft, ChevronRight, Quote, ZoomIn, UserPlus, Target, ClipboardCheck, Trophy, Sparkles, Activity, CheckCircle2, Lock, RefreshCw, Zap, User as UserIcon, LogOut } from 'lucide-react'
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

const FEAT_CATEGORIES = ['nutrition', 'nutrition', 'safety', 'safety', 'gym', 'gym']

function Features() {
  const t = useT()
  const [activeTab, setActiveTab] = useState('all')
  const [mealIdx, setMealIdx] = useState(0)
  const currentMeal = D.featWidgets.meals[mealIdx]

  const items = D.features
    .map(([ic, ti, de, hot], k) => ({ ic, ti, de, hot, k, cat: FEAT_CATEGORIES[k] }))
    .filter(x => activeTab === 'all' || x.cat === activeTab)

  return (
    <section id="features" className="sec feat-s">
      <div className="wrap">
        <Head k="features" />

        <div className="feat-filter-bar" role="tablist">
          {D.featFilters.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              className={'feat-tab' + (activeTab === id ? ' on' : '')}
              onClick={() => setActiveTab(id)}
            >
              {t(label)}
            </button>
          ))}
        </div>

        <div className={'feat-bento' + (activeTab !== 'all' ? ' is-filtered' : '')}>
          {items.map(({ ic, ti, de, k }) => {
            const Ico = IC[ic]

            if (k === 0) {
              return (
                <article key={k} className={'feat-card fb-card fb-ai f0' + (activeTab === 'all' ? ' fb-span-8' : ' fb-half')}>
                  <div className="fb-top">
                    <div className="fb-badge-group">
                      <span className="glyph"><Ico size={22} /></span>
                      <span className="fb-pill-ai">
                        <Sparkles size={13} />
                        <span>{t(['ذكاء اصطناعي تكيفي', 'Adaptive AI'])}</span>
                      </span>
                    </div>
                    <em>01</em>
                  </div>

                  <div className="fb-body">
                    <span className="tag">{t(D.tags[0])}</span>
                    <h3>{t(ti)}</h3>
                    <p>{t(de)}</p>
                  </div>

                  <div className="fb-macro-widget">
                    <div className="fb-meal-row">
                      <div className="fb-meal-info">
                        <span className="fb-meal-dot" />
                        <b>{t(currentMeal.name)}</b>
                      </div>
                      <div className="fb-meal-actions">
                        <span className="fb-cal-chip"><b>{currentMeal.cal}</b> <small>kcal</small></span>
                        <button
                          type="button"
                          className="fb-swap-btn"
                          onClick={() => setMealIdx(mealIdx === 0 ? 1 : 0)}
                          title={t(['تبديل الوجبة واحتساب الماكروز تلقائياً', 'Swap meal and auto-rebalance macros'])}
                        >
                          <RefreshCw size={12} className={mealIdx === 1 ? 'fb-spin' : ''} />
                          <span>{t(['تبديل ذكي', 'Smart swap'])}</span>
                        </button>
                      </div>
                    </div>

                    <div className="fb-macro-bars">
                      <div className="fb-mcol">
                        <div className="fb-mlbl"><span>{t(['بروتين', 'Protein'])}</span><b>{currentMeal.p}g</b></div>
                        <div className="fb-bar"><i style={{ width: `${(currentMeal.p / 50) * 100}%`, background: 'var(--spring)' }} /></div>
                      </div>
                      <div className="fb-mcol">
                        <div className="fb-mlbl"><span>{t(['كارب', 'Carbs'])}</span><b>{currentMeal.c}g</b></div>
                        <div className="fb-bar"><i style={{ width: `${(currentMeal.c / 60) * 100}%`, background: 'var(--terra)' }} /></div>
                      </div>
                      <div className="fb-mcol">
                        <div className="fb-mlbl"><span>{t(['دهون', 'Fats'])}</span><b>{currentMeal.f}g</b></div>
                        <div className="fb-bar"><i style={{ width: `${(currentMeal.f / 25) * 100}%`, background: 'var(--leaf-d)' }} /></div>
                      </div>
                    </div>

                    <div className="fb-mifflin-note">
                      <CheckCircle2 size={14} />
                      <span>{t(D.featWidgets.mifflinNote)}</span>
                    </div>
                  </div>
                </article>
              )
            }

            if (k === 1) {
              return (
                <article key={k} className={'feat-card fb-card fb-coach f1' + (activeTab === 'all' ? ' fb-span-4' : ' fb-half')}>
                  <div className="fb-top">
                    <span className="glyph"><Ico size={22} /></span>
                    <em>02</em>
                  </div>

                  <div className="fb-body">
                    <span className="tag">{t(D.tags[1])}</span>
                    <h3>{t(ti)}</h3>
                    <p>{t(de)}</p>
                  </div>

                  <div className="fb-coach-widget">
                    <div className="fb-coach-header">
                      <div className="fb-coach-av">
                        <UserCheck size={18} />
                        <span className="fb-verified-seal"><Check size={10} strokeWidth={3} /></span>
                      </div>
                      <div className="fb-coach-meta">
                        <b>{t(D.featWidgets.coach.name)}</b>
                        <small>{t(D.featWidgets.coach.role)}</small>
                      </div>
                    </div>
                    <div className="fb-coach-status">
                      <span className="fb-live-dot" />
                      <span>{t(D.featWidgets.coach.status)}</span>
                    </div>
                    <p className="fb-coach-quote">{t(D.featWidgets.coach.quote)}</p>
                  </div>
                </article>
              )
            }

            if (k === 2) {
              return (
                <article key={k} className={'feat-card fb-card fb-acwr f2' + (activeTab === 'all' ? ' fb-span-4' : ' fb-half')}>
                  <div className="fb-top">
                    <span className="glyph"><Ico size={22} /></span>
                    <em>03</em>
                  </div>

                  <div className="fb-body">
                    <span className="tag">{t(D.tags[2])}</span>
                    <h3>{t(ti)}</h3>
                    <p>{t(de)}</p>
                  </div>

                  <div className="fb-acwr-widget">
                    <div className="fb-acwr-top">
                      <div className="fb-acwr-val">
                        <b>{D.featWidgets.acwr.val}</b>
                        <small>{t(D.featWidgets.acwr.label)}</small>
                      </div>
                      <span className="fb-chip-safe">{t(D.featWidgets.acwr.zone)}</span>
                    </div>

                    <div className="fb-sparkline-wrap">
                      <svg className="fb-sparkline" viewBox="0 0 240 50" fill="none">
                        <defs>
                          <linearGradient id="acwrGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--leaf)" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="var(--leaf)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <rect x="0" y="8" width="240" height="34" fill="color-mix(in srgb, var(--spring) 15%, transparent)" rx="6" />
                        <path d="M0,40 Q35,38 70,30 T140,20 T190,18 T240,22" stroke="var(--leaf-d)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                        <path d="M0,40 Q35,38 70,30 T140,20 T190,18 T240,22 L240,50 L0,50 Z" fill="url(#acwrGrad)" />
                        <circle cx="190" cy="18" r="4.5" fill="var(--terra)" stroke="#fff" strokeWidth="2" />
                      </svg>
                    </div>

                    <div className="fb-acwr-note">
                      <Activity size={14} />
                      <span>{t(D.featWidgets.acwr.note)}</span>
                    </div>
                  </div>
                </article>
              )
            }

            if (k === 3) {
              return (
                <article key={k} className={'feat-card fb-card fb-safety f3' + (activeTab === 'all' ? ' fb-span-4' : ' fb-half')}>
                  <div className="fb-top">
                    <span className="glyph"><Ico size={22} /></span>
                    <em>04</em>
                  </div>

                  <div className="fb-body">
                    <span className="tag">{t(D.tags[3])}</span>
                    <h3>{t(ti)}</h3>
                    <p>{t(de)}</p>
                  </div>

                  <div className="fb-safety-widget">
                    <div className="fb-safety-title">
                      <Lock size={14} />
                      <span>{t(D.featWidgets.safety.title)}</span>
                    </div>
                    <ul className="fb-safety-list">
                      {D.featWidgets.safety.items.map((it, idx) => (
                        <li key={idx}>
                          <CheckCircle2 size={15} />
                          <span>{t(it)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              )
            }

            if (k === 4) {
              return (
                <article key={k} className={'feat-card fb-card fb-equip f4' + (activeTab === 'all' ? ' fb-span-4' : ' fb-half')}>
                  <div className="fb-top">
                    <span className="glyph"><Ico size={22} /></span>
                    <em>05</em>
                  </div>

                  <div className="fb-body">
                    <span className="tag">{t(D.tags[4])}</span>
                    <h3>{t(ti)}</h3>
                    <p>{t(de)}</p>
                  </div>

                  <div className="fb-equip-widget">
                    <div className="fb-equip-title">
                      <Zap size={14} />
                      <span>{t(D.featWidgets.equip.title)}</span>
                    </div>
                    <div className="fb-equip-chips">
                      {D.featWidgets.equip.items.map((it, idx) => (
                        <span key={idx} className="fb-equip-chip">
                          <Check size={11} strokeWidth={2.5} />
                          {it}
                        </span>
                      ))}
                    </div>
                    <p className="fb-equip-note">{t(D.featWidgets.equip.note)}</p>
                  </div>
                </article>
              )
            }

            return (
              <article key={k} className={'feat-card fb-card fb-record f5' + (activeTab === 'all' ? ' fb-span-12' : ' fb-half')}>
                <div className="fb-record-layout">
                  <div className="fb-record-info">
                    <div className="fb-top">
                      <span className="glyph"><Ico size={22} /></span>
                      <em>06</em>
                    </div>
                    <span className="tag">{t(D.tags[5])}</span>
                    <h3>{t(ti)}</h3>
                    <p>{t(de)}</p>
                    <div className="fb-record-badges">
                      {D.featWidgets.record.badges.map((b, idx) => (
                        <span key={idx} className="chip line">
                          {idx === 0 ? <Lock size={13} /> : <Building2 size={13} />}
                          {t(b)}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="fb-record-preview">
                    <div className="fb-inbody-head">
                      <b>{t(D.featWidgets.record.title)}</b>
                      <span className="fb-live-pill"><span className="fb-live-dot" /> LIVE SYNC</span>
                    </div>
                    <div className="fb-inbody-grid">
                      {D.featWidgets.record.metrics.map(([label, val, status], idx) => (
                        <div key={idx} className="fb-inbody-tile">
                          <span className="fb-inbody-lbl">{t(label)}</span>
                          <b className="fb-inbody-val">{val}</b>
                          <small className="fb-inbody-sub">{t(status)}</small>
                        </div>
                      ))}
                    </div>
                    <div className="fb-inbody-foot">
                      <CheckCircle2 size={14} />
                      <span>{t(D.featWidgets.record.note)}</span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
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
  const [lb, setLb] = useState(null)
  const go = (n) => setLb((x) => (x + n + D.gallery.length) % D.gallery.length)
  useEffect(() => { const f = (e) => { if (lb === null) return; if (e.key === 'Escape') setLb(null); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [lb])
  return (
    <section id="gallery" className="sec gal-s"><div className="wrap"><Head k="gallery" />
      <div className="gal-board">{D.gallery.map((g, k) => (
        <button key={k} className={'g' + k} onClick={() => setLb(k)}>
          <img src={img(g, 900)} alt="" loading="lazy" />
          <span className="g-ov"><small>0{k + 1}</small><ZoomIn size={18} /></span>
        </button>))}</div>
      {lb !== null && <div className="lb" dir="ltr" onClick={() => setLb(null)}>
        <button className="x" aria-label="close"><X size={26} /></button>
        <button className="nv l" aria-label="previous" onClick={(e) => { e.stopPropagation(); go(-1) }}><ChevronLeft size={30} /></button>
        <img src={img(D.gallery[lb], 1400)} alt="" onClick={(e) => e.stopPropagation()} />
        <button className="nv r" aria-label="next" onClick={(e) => { e.stopPropagation(); go(1) }}><ChevronRight size={30} /></button>
        <span className="cnt">{lb + 1} / {D.gallery.length}</span>
      </div>}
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

function AppBanner() {
  const t = useT(); const a = D.app; const ic = [Dumbbell, Utensils, Droplets]
  return (
    <section className="sec flush"><div className="wrap"><div className="banner">
      <div><h2><Rich s={t(a.t)} /></h2><p>{t(a.d)}</p>
        <div className="row"><a className="store" href="#">App Store</a><a className="store" href="#">Google Play</a></div></div>
      <div className="mock"><p><b>{t(a.today)}</b><em>{t(a.pct)}</em></p>{a.items.map((x, k) => { const I = ic[k]; return <div key={k}><I size={18} />{t(x)}</div> })}</div>
    </div></div></section>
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
