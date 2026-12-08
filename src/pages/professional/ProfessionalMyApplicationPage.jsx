import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { professionalsApi, normalizeProfessionalApplication } from '../../api/professionals';
import { getErrorMessage } from '../../api/errorHandler';
import { ProfessionalApplicationStatusCard } from './components';

export function ProfessionalMyApplicationPage() {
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
        const response = await professionalsApi.getMyApplication();
        if (!active) return;

        if (response.isSuccess && response.object) {
          setResult(normalizeProfessionalApplication(response.object));
        } else if (
          response.status === 404 ||
          response.message === 'Professional.NotSubmitted' ||
          response.message === 'Professional.NotFound' ||
          response.message === 'User.UserNotFound'
        ) {
          setNotFound(true);
          setError(translate(D.professional.notFoundMy));
        } else if (response.status === 401) {
          setError(translate(D.auth.sessionExpiredMsg));
        } else {
          const lang = document.documentElement.lang || 'ar';
          setError(getErrorMessage(response, lang) || translate(D.professional.statusLoadError));
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || translate(D.professional.statusLoadError));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, []);

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card" style={{ maxWidth: 760 }}>
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>

          <div className="auth-header">
            <h2>{t(D.professional.myTitle)}</h2>
            <p>{t(D.professional.mySub)}</p>
          </div>

          {loading && (
            <div className="captain-loading" role="status">
              <span className="page-spinner" />
              <span>{t(D.professional.loadingStatus)}</span>
            </div>
          )}

          {!loading && error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{error}</span>
                {notFound && (
                  <Link to="/professional/apply" className="auth-alert-action">
                    {t(D.professional.applyNow)} &larr;
                  </Link>
                )}
              </div>
            </div>
          )}

          {!loading && result && <ProfessionalApplicationStatusCard application={result} />}

          {!loading && !result && !error && (
            <div className="auth-helper-text">
              <Info size={16} />
              <span>{t(D.professional.statusSub)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
