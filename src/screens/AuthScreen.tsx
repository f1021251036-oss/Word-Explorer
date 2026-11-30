import { useEffect, useRef, useState } from 'react';
import { AccessibleDialog } from '../components/AccessibleDialog';
import {
  CheckmarkIcon,
  CompassIcon,
  ShieldIcon,
} from '../components/ExpeditionIcons';
import type { AuthScreenMode, BackendConfigStatus } from '../data/models';
import { useT } from '../i18n/strings';

interface AuthScreenProps {
  mode: AuthScreenMode;
  error: string | null;
  successMessage: string | null;
  isLoading: boolean;
  backendStatus: BackendConfigStatus;
  googleWebClientId?: string;
  showBackendDialog: boolean;
  onGoogleSignIn: () => void;
  onGoogleCredential?: (idToken: string) => void;
  onQuickDemo: () => void;
  onToggleBackendDialog: (open: boolean) => void;
}

export function AuthScreen({
  mode,
  error,
  successMessage,
  isLoading,
  backendStatus,
  googleWebClientId,
  showBackendDialog,
  onGoogleSignIn,
  onGoogleCredential,
  onQuickDemo,
  onToggleBackendDialog,
}: AuthScreenProps) {
  const { t } = useT();
  const [gisRendered, setGisRendered] = useState(false);
  const gisContainerRef = useRef<HTMLDivElement>(null);

  const onGoogleCredentialRef = useRef(onGoogleCredential);
  onGoogleCredentialRef.current = onGoogleCredential;

  useEffect(() => {
    if (!googleWebClientId || !onGoogleCredentialRef.current || !gisContainerRef.current) {
      setGisRendered(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let lastWidth = 0;
    let resizeObserver: ResizeObserver | null = null;

    const renderGisButton = () => {
      const gis = window.google?.accounts?.id;
      const container = gisContainerRef.current;
      if (!gis || !container) return;
      const parentWidth = container.parentElement?.clientWidth ?? 0;
      const targetWidth = parentWidth > 0
        ? Math.min(360, Math.max(180, Math.floor(parentWidth)))
        : 240;
      if (Math.abs(targetWidth - lastWidth) < 4) return;
      lastWidth = targetWidth;
      container.innerHTML = '';
      gis.renderButton(container, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: targetWidth,
      });
    };

    const initGis = () => {
      if (cancelled) return true;
      const gis = window.google?.accounts?.id;
      const container = gisContainerRef.current;
      if (!gis || !container) return false;
      gis.initialize({
        client_id: googleWebClientId,
        callback: (resp) => {
          if (resp.credential) {
            onGoogleCredentialRef.current?.(resp.credential);
          }
        },
      });
      renderGisButton();
      setGisRendered(true);
      if (typeof ResizeObserver !== 'undefined' && container.parentElement) {
        resizeObserver = new ResizeObserver(() => {
          if (!cancelled) renderGisButton();
        });
        resizeObserver.observe(container.parentElement);
      }
      return true;
    };
    if (initGis()) {
      return () => {
        cancelled = true;
        resizeObserver?.disconnect();
      };
    }
    const timer = window.setInterval(() => {
      attempts += 1;
      if (initGis() || attempts > 25) {
        window.clearInterval(timer);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      resizeObserver?.disconnect();
      setGisRendered(false);
    };
  }, [googleWebClientId, mode]);

  return (
    <div className="auth-page">
      <div className="auth-layout">
        {/* Left Hero Visual Column */}
        <section className="auth-hero-card" aria-label={t('auth.heroAria')}>
          <img
            src="/assets/img_login_hero_adventure.jpg"
            alt="Word Explorer Adventure Realm"
            className="auth-hero-img"
            width={1376}
            height={768}
            decoding="async"
            {...({ fetchpriority: 'high' } as Record<string, string>)}
          />
          <div className="auth-hero-scrim" aria-hidden="true" />
          <div className="auth-hero-overlay">
            <span className="auth-hero-kicker">{t('auth.heroKicker')}</span>
            <h1 className="auth-hero-title">WORD EXPLORER</h1>
            <p className="auth-hero-sub">{t('auth.heroSub')}</p>
          </div>
        </section>

        {/* Right Form Card */}
        <section className="auth-form-col" aria-label={t('auth.formAria')}>
          <div className="auth-card">
            <div className="auth-header-block" style={{ marginBottom: '24px', textAlign: 'center' }}>
              <h2 className="auth-section-heading" style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
                {t('auth.heading')}
              </h2>
              <p className="auth-muted-copy" style={{ margin: 0, fontSize: '0.95rem', color: 'var(--color-text-muted-on-paper)' }}>
                {t('auth.subheading')}
              </p>
            </div>

            {error && (
              <div className="auth-alert auth-alert--error" role="alert">
                {error}
              </div>
            )}
            {successMessage && (
              <div className="auth-alert auth-alert--success" role="status">
                {successMessage}
              </div>
            )}

            <div className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {googleWebClientId && (
                <div
                  ref={gisContainerRef}
                  style={{
                    display: gisRendered ? 'flex' : 'none',
                    justifyContent: 'center',
                    width: '100%',
                    minHeight: '44px',
                  }}
                />
              )}

              {(!gisRendered || isLoading) && (
                <button
                  type="button"
                  className="btn auth-google-btn"
                  onClick={onGoogleSignIn}
                  disabled={isLoading}
                  data-testid="google_signin_button"
                  style={{ minHeight: '48px', fontSize: '1rem', fontWeight: 600 }}
                >
                  <span aria-hidden="true" style={{ fontSize: '1.2rem', marginRight: '8px' }}>G</span>
                  <span>{isLoading ? t('auth.signingIn') : t('auth.signInGoogle')}</span>
                </button>
              )}

              <div className="auth-divider">
                <span>{t('auth.or')}</span>
              </div>

              <button
                type="button"
                className="btn auth-demo-btn"
                onClick={onQuickDemo}
                disabled={isLoading}
                data-testid="quick_demo_button"
                style={{ minHeight: '48px', fontSize: '1rem' }}
              >
                <CompassIcon size={18} />
                <span>{t('auth.quickDemo')}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className="auth-status-btn"
            onClick={() => onToggleBackendDialog(true)}
            data-testid="backend_status_button"
          >
            <ShieldIcon size={16} />
            <span>{t('auth.backendStatusBtn')}</span>
          </button>

          <p className="auth-footer-note">{t('auth.footerNote')}</p>
        </section>
      </div>

      {showBackendDialog && (
        <AccessibleDialog
          title={t('auth.backendDialogTitle')}
          onClose={() => onToggleBackendDialog(false)}
          maxWidthPx={600}
        >
          <p style={{ marginTop: 0, color: 'var(--color-text-muted-on-paper)', fontSize: '0.88rem' }}>
            {t('auth.backendDialogDesc')}
          </p>
          <div className="backend-status-list">
            <StatusRow
              title={t('auth.oauthTitle')}
              active={backendStatus.googleOAuthClientIdConfigured}
              activeLabel={t('auth.statusActive')}
              pendingLabel={t('auth.statusNeedsEnv')}
              details={
                backendStatus.googleOAuthClientIdConfigured
                  ? t('auth.oauthConfigured', {
                      preview: backendStatus.googleOAuthClientIdPreview ?? t('auth.serverReady'),
                    })
                  : t('auth.oauthMissing')
              }
            />
            <StatusRow
              title={t('auth.dailyLimitTitle')}
              active
              activeLabel={t('auth.statusActive')}
              pendingLabel={t('auth.statusNeedsEnv')}
              details={backendStatus.dailyLimitStatus}
            />
          </div>
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onToggleBackendDialog(false)}
            >
              {t('common.close')}
            </button>
          </div>
        </AccessibleDialog>
      )}
    </div>
  );
}

function StatusRow({
  title,
  active,
  activeLabel,
  pendingLabel,
  details,
}: {
  title: string;
  active: boolean;
  activeLabel: string;
  pendingLabel: string;
  details: string;
}) {
  return (
    <div className={`backend-status-item ${active ? 'is-active' : 'is-pending'}`}>
      <div className="backend-status-top">
        <strong>{title}</strong>
        <span className={`pill-badge ${active ? 'pill-badge--available' : 'pill-badge--active'}`}>
          {active ? (
            <>
              <CheckmarkIcon size={12} /> {activeLabel}
            </>
          ) : (
            pendingLabel
          )}
        </span>
      </div>
      <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted-on-paper)' }}>{details}</p>
    </div>
  );
}
