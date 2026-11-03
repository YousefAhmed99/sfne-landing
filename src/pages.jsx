import { useContext } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { D, img } from './data'
import { Auth, useT } from './ctx'

export function NotFound() {
  const t = useT()
  return <main className="wrap page-c"><h1>404</h1><p className="muted">{t(D.ui.nf)}</p><Link className="btn primary" to="/">{t(D.ui.home)}</Link></main>
}

export function Article() {
  const { id } = useParams(); const t = useT(); const { open } = useContext(Auth)
  const b = D.blog[+id]; const body = D.articles[+id]
  if (!b || !body) return <NotFound />
  return (
    <main className="wrap narrow art">
      <Link to="/#blog" className="more"><ArrowRight size={16} className="flip" />{t(D.ui.back)}</Link>
      <div className="meta"><span className="chip">{t(b.cat)}</span><small>{b.min} {t(D.ui.min)}</small></div>
      <h1>{t(b.t)}</h1>
      <img className="round" src={img(b.img || '1490645935967-10de6ba17061', 1200)} alt="" />
      {body.map((p, k) => <p key={k}>{t(p)}</p>)}
      <div className="art-cta"><b>{t(D.ui.cta1)}</b><button className="btn accent" onClick={() => open('signup')}>{t(D.ui.signup)}</button></div>
    </main>
  )
}

