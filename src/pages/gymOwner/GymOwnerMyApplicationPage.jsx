import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { gymOwnersApi, normalizeGymOwnerApplication } from '../../api/gymOwners';
import { getErrorMessage } from '../../api/errorHandler';
import { GymOwnerApplicationStatusCard } from './components';
import { clearGymOwnerPrefill } from './GymOwnerApplyForm';

export function GymOwnerMyApplicationPage() {
  const t = useT();
  const tRef = useRef(t);
  useEffect(() => { tRef.current = t; }, [t]);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  useLangChangeReset(() => { setError(''); });

  useEffect(() => {
    let active = true;
    const translate = tRef.current;
    setLoading(true);
    (async () => {
      try {
        const response = await gymOwnersApi.getMyApplication();
        if (!active) return;
        if (response.isSuccess && response.object) {
          const app = normalizeGymOwnerApplication(response.object);
          setResult(app);
          if (app.statusKey === 'approved') clearGymOwnerPrefill();
        } else if (response.status === 404 || response.message === 'GymOwner.NotSubmitted' || response.message === 'GymOwner.NotFound' || response.message === 'User.UserNotFound') {
          setNotFound(true);
          setError(translate(D.gymOwner.notFoundMy));
        } else if (response.status === 401) {
          setError(translate(D.auth.sessionExpiredMsg));
        } else {
          const lang = document.documentElement.lang || 'ar';
          setError(getErrorMessage(response, lang) || translate(D.gymOwner.statusLoadError));
        }
      } catch (requestError) {
        if (active) setError(requestError.message || translate(D.gymOwner.statusLoadError));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <Link to="/" className="auth-back-link"><ArrowRight size={16} className="flip" /><span>{t(D.auth.backToHome)}</span></Link>
          <div className="auth-header"><h2>{t(D.gymOwner.myTitle)}</h2><p>{t(D.gymOwner.mySub)}</p></div>

          {loading && <div className="captain-loading" role="status"><span className="page-spinner" /><span>{t(D.gymOwner.loadingStatus)}</span></div>}
          {!loading && error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {notFound && <Link to="/gym-owner/status" className="auth-alert-action">{t(D.gymOwner.trackApplication)} &larr;</Link>}
              </div>
            </div>
          )}
          {!loading && result && <GymOwnerApplicationStatusCard application={result} />}
          {!loading && !result && !error && <div className="auth-helper-text"><Info size={16} /><span>{t(D.gymOwner.statusIntro)}</span></div>}
        </div>
      </div>
    </div>
  );
}
