import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getCurrentUiLang, tFor } from '../i18n/strings';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || tFor(getCurrentUiLang(), 'error.defaultMessage'),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Error details kept out of DOM except concise fallback message; surface in console only if needed
    void info;
    void error;
  }

  render() {
    if (this.state.hasError) {
      const lang = getCurrentUiLang();
      return (
        <div className="flow-page" role="alert">
          <main className="flow-container flow-container--centered">
            <div className="onboarding-card">
              <div className="onboarding-emblem" aria-hidden="true">
                <span>🛠️</span>
              </div>
              <h1 className="flow-heading">{tFor(lang, 'error.heading')}</h1>
              <p className="flow-subcopy">
                {tFor(lang, 'error.body')}
              </p>
              {this.state.errorMessage && (
                <p className="auth-muted-copy" style={{ fontSize: '0.82rem' }}>
                  {tFor(lang, 'error.detailPrefix')} {this.state.errorMessage}
                </p>
              )}
              <div className="flow-footer-actions" style={{ width: '100%' }}>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => window.location.reload()}
                >
                  {tFor(lang, 'error.reload')}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    this.setState({ hasError: false, errorMessage: null });
                    window.location.assign('/map');
                  }}
                >
                  {tFor(lang, 'error.backToMap')}
                </button>
              </div>
            </div>
          </main>
        </div>
      );
    }

    return this.props.children;
  }
}
