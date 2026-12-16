import { useContext } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { D, img } from './data'
import { Auth, useT } from './ctx'

export { LoginPage } from './pages/auth/LoginPage'
export { RegisterPage } from './pages/auth/RegisterPage'
export { ConfirmEmailPage } from './pages/auth/ConfirmEmailPage'
export { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
export { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
export { GoogleCallbackPage } from './pages/auth/GoogleCallbackPage'
export { ProfilePage } from './pages/auth/ProfilePage'
export { CaptainApplyPage } from './pages/captain/CaptainApplyPage'
export { CaptainStatusPage } from './pages/captain/CaptainStatusPage'
export { CaptainMyApplicationPage } from './pages/captain/CaptainMyApplicationPage'
export { CaptainResubmitPage } from './pages/captain/CaptainResubmitPage'
export { ProfessionalApplyPage } from './pages/professional/ProfessionalApplyPage'
export { ProfessionalReceivedPage } from './pages/professional/ProfessionalReceivedPage'
export { ProfessionalStatusPage } from './pages/professional/ProfessionalStatusPage'
export { ProfessionalResubmitPage } from './pages/professional/ProfessionalResubmitPage'
export { ProfessionalMyApplicationPage } from './pages/professional/ProfessionalMyApplicationPage'
export { GymOwnerApplyPage } from './pages/gymOwner/GymOwnerApplyPage'
export { GymOwnerStatusPage } from './pages/gymOwner/GymOwnerStatusPage'
export { GymOwnerMyApplicationPage } from './pages/gymOwner/GymOwnerMyApplicationPage'
export { GymOwnerResubmitPage } from './pages/gymOwner/GymOwnerResubmitPage'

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
      <div className="art-cta"><b>{t(D.ui.cta1)}</b><Link to="/register" className="btn accent">{t(D.ui.signup)}</Link></div>
    </main>
  )
}

