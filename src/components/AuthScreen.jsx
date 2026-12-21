
import { useCallback, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
  UserPlus,
  Mail
} from 'lucide-react';

import ThreeHero from './ThreeHero.jsx';
import Turnstile from './Turnstile.jsx';

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function AuthScreen({
  ownerClaimed,
  onStudentRegister,
  onLogin,
  onOwnerClaim,
  onPasswordResetRequest,
  busy,
  backendReady
}) {
  const [mode, setMode] = useState('student-login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaRound, setCaptchaRound] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState(null);

  const handleCaptcha = useCallback((token) => {
    setCaptchaToken(token);
  }, []);

  const resetCaptcha = () => {
    setCaptchaToken('');
    setCaptchaRound((value) => value + 1);
  };

  const changeMode = (next) => {
    setMode(next);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
    setSetupKey('');
    resetCaptcha();
  };

  const submit = async (event) => {
    event.preventDefault();
    setNotice(null);

    const cleanUsername = username.trim().toLowerCase();

    if (
      cleanUsername.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanUsername)
    ) {
      setNotice({
        type: 'error',
        text: 'Please enter a valid email address.'
      });
      return;
    }

    if (!backendReady) {
      setNotice({
        type: 'error',
        text: 'Connect Supabase first. Follow SETUP.md in the project folder.'
      });
      return;
    }

    // Password recovery request
    if (mode === 'student-forgot-password') {
      try {
        if (!onPasswordResetRequest) {
          throw new Error('Password recovery is not connected yet.');
        }

        const result = await onPasswordResetRequest({
          email: cleanUsername
        });

        if (result?.error) {
          throw new Error(result.error);
        }

        setNotice({
          type: 'success',
          text: result?.message ||
            'If an account exists with this email, a recovery link will be sent.'
        });
      } catch (error) {
        setNotice({
          type: 'error',
          text: error.message || 'Could not request a password reset.'
        });
      }

      return;
    }

    if (password.length < 10) {
      setNotice({
        type: 'error',
        text: 'Use a password with at least 10 characters.'
      });
      return;
    }

    if (
      mode === 'student-signup' ||
      mode === 'owner-setup'
    ) {
      if (password !== confirmPassword) {
        setNotice({
          type: 'error',
          text: 'The two passwords do not match.'
        });
        return;
      }
    }

    if (!captchaToken) {
      setNotice({
        type: 'error',
        text: 'Complete the CAPTCHA before continuing.'
      });
      return;
    }

    try {
      let result;

      if (mode === 'student-signup') {
        result = await onStudentRegister({
          username: cleanUsername,
          password,
          captchaToken
        });
      } else if (mode === 'owner-setup') {
        result = await onOwnerClaim({
          username: cleanUsername,
          password,
          setupKey,
          captchaToken
        });
      } else {
        result = await onLogin({
          username: cleanUsername,
          password,
          captchaToken,
          expectedRole: mode === 'owner-login' ? 'owner' : 'student'
        });
      }

      if (result?.error) {
        throw new Error(result.error);
      }

      if (result?.message) {
        if (mode === 'owner-setup') {
          setMode('owner-login');
        }

        if (mode === 'student-signup') {
          setMode('student-login');
        }

        setNotice({
          type: 'success',
          text: result.message
        });
      }
    } catch (error) {
      setNotice({
        type: 'error',
        text: error.message || 'Something went wrong. Please try again.'
      });
    } finally {
      resetCaptcha();
      setPassword('');
      setConfirmPassword('');
    }
  };

  const title =
    mode === 'student-signup'
      ? 'Create your student ID'
      : mode === 'owner-setup'
      ? 'Claim the owner account'
      : mode === 'owner-login'
      ? 'Owner access'
      : mode === 'student-forgot-password'
      ? 'Reset your password'
      : 'Welcome back';

  const subtitle =
    mode === 'student-signup'
      ? 'Create an account to start your learning journey.'
      : mode === 'owner-setup'
      ? 'One-time setup. This option closes after the first owner account is claimed.'
      : mode === 'owner-login'
      ? 'Private sign-in for the single registered owner.'
      : mode === 'student-forgot-password'
      ? 'Enter your registered email address to request a recovery link.'
      : 'Sign in with your MAGNETRA email address.';

  const isForgotMode = mode === 'student-forgot-password';

  return (
    <main className="auth-page">
      <div className="auth-backdrop-grid" />

      <header className="auth-topbar">
        <a className="brand" href="#top" aria-label="MAGNETRA home">
          <span className="brand-mark">
            <Activity size={21} strokeWidth={2.3} />
          </span>
          <span>
            <strong>MAGNETRA</strong>
            <small>ENGINEERING ACADEMY</small>
          </span>
        </a>

        <span className="topbar-status">
          <i /> INTERACTIVE LEARNING PLATFORM
        </span>
      </header>

      <section className="auth-layout" id="top">
        <div className="auth-story">
          <div className="eyebrow">
            <Sparkles size={14} /> LEARN ENGINEERING IN 3D
          </div>

          <h1>
            Understand what
            <br />
            <span>powers the world.</span>
          </h1>

          <p className="auth-intro">
            Explore electrical engineering through interactive models,
            clear explanations, diagrams and guided practice.
          </p>

          <div className="hero-model-wrap">
            <ThreeHero />
          </div>

          <div className="auth-feature-row">
            <div>
              <span className="feature-icon">
                <Activity size={17} />
              </span>
              <b>Interactive 3D</b>
              <small>Explore components</small>
            </div>

            <div>
              <span className="feature-icon">
                <BookOpen size={17} />
              </span>
              <b>Structured lessons</b>
              <small>Learn step by step</small>
            </div>

            <div>
              <span className="feature-icon">
                <ShieldCheck size={17} />
              </span>
              <b>Saved progress</b>
              <small>Your own account</small>
            </div>
          </div>
        </div>

        <div className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card-heading">
              <div className="auth-icon">
                <LockKeyhole size={19} />
              </div>

              <div>
                <div className="eyebrow">SECURE ACCESS</div>
                <h2>{title}</h2>
                <p>{subtitle}</p>
              </div>
            </div>

            <div className="auth-tabs">
              <button
                className={mode.startsWith('student') ? 'active' : ''}
                onClick={() => changeMode('student-login')}
                type="button"
              >
                <UserRound size={15} /> Student
              </button>

              <button
                className={mode.startsWith('owner') ? 'active' : ''}
                onClick={() => changeMode('owner-login')}
                type="button"
              >
                <LockKeyhole size={15} /> Owner
              </button>
            </div>

            <form onSubmit={submit} className="auth-form">
              <label htmlFor="user-id">EMAIL ADDRESS</label>

              <div className="input-shell">
                <UserRound size={16} />

                <input
                  id="user-id"
                  type="email"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  placeholder="Enter your email address"
                  maxLength={254}
                  required
                />
              </div>

              {!isForgotMode && (
                <>
                  <label htmlFor="user-password">PASSWORD</label>

                  <div className="input-shell">
                    <LockKeyhole size={16} />

                    <input
                      id="user-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode.includes('login')
                          ? 'current-password'
                          : 'new-password'
                      }
                      placeholder="Minimum 10 characters"
                      required
                    />

                    <button
                      className="show-password"
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>

                  {(mode === 'student-signup' || mode === 'owner-setup') && (
                    <>
                      <label htmlFor="confirm-password">
                        CONFIRM PASSWORD
                      </label>

                      <div className="input-shell">
                        <LockKeyhole size={16} />

                        <input
                          id="confirm-password"
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          type="password"
                          autoComplete="new-password"
                          placeholder="Enter password again"
                          required
                        />
                      </div>
                    </>
                  )}

                  {mode === 'owner-setup' && (
                    <>
                      <label htmlFor="owner-key">
                        ONE-TIME OWNER SETUP KEY
                      </label>

                      <div className="input-shell">
                        <ShieldCheck size={16} />

                        <input
                          id="owner-key"
                          value={setupKey}
                          onChange={(event) => setSetupKey(event.target.value)}
                          type="password"
                          placeholder="Private setup key"
                          required
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {!isForgotMode && (
                <>
                  <label>SECURITY CHECK</label>

                  <div className="captcha-panel">
                    <Turnstile
                      key={captchaRound}
                      siteKey={siteKey}
                      onToken={handleCaptcha}
                    />
                  </div>
                </>
              )}

              {notice && (
                <div
                  className={`form-notice ${notice.type}`}
                  role="status"
                >
                  {notice.text}
                </div>
              )}

              {!backendReady && (
                <div className="config-notice">
                  Setup required: connect your Supabase project before
                  accounts can be created or used.
                </div>
              )}

              <button
                className="primary-button auth-submit"
                type="submit"
                disabled={
                  busy ||
                  !backendReady ||
                  (!isForgotMode && !captchaToken)
                }
              >
                {busy ? (
                  <span className="spinner" />
                ) : (
                  <>
                    {isForgotMode
                      ? 'Send recovery link'
                      : mode === 'student-signup' || mode === 'owner-setup'
                      ? 'Create account'
                      : 'Sign in'}
                    {isForgotMode ? (
                      <Mail size={17} />
                    ) : (
                      <ArrowRight size={17} />
                    )}
                  </>
                )}
              </button>
            </form>

            <div className="auth-switches">
              {mode === 'student-login' && (
                <>
                  <button
                    type="button"
                    onClick={() => changeMode('student-forgot-password')}
                  >
                    Forgot password?
                  </button>

                  <button
                    type="button"
                    onClick={() => changeMode('student-signup')}
                  >
                    <UserPlus size={15} /> New student? Create an account
                  </button>
                </>
              )}

              {isForgotMode && (
                <button
                  type="button"
                  onClick={() => changeMode('student-login')}
                >
                  Back to student login
                </button>
              )}

              {mode === 'student-signup' && (
                <button
                  type="button"
                  onClick={() => changeMode('student-login')}
                >
                  Already registered? Sign in
                </button>
              )}

              {mode === 'owner-login' && !ownerClaimed && (
                <button
                  type="button"
                  onClick={() => changeMode('owner-setup')}
                >
                  First-time owner setup
                </button>
              )}

              {mode === 'owner-login' && ownerClaimed && (
                <span className="locked-label">
                  <ShieldCheck size={14} /> One owner account is already
                  registered
                </span>
              )}

              {mode === 'owner-setup' && (
                <button
                  type="button"
                  onClick={() => changeMode('owner-login')}
                >
                 Back to teacher login
                </button>
              )}
            </div>

            <div className="auth-card-foot">
              <span>MAGNETRA ACCESS CONTROL</span>
              <span>v1.0</span>
            </div>
          </div>

          <p className="legal-note">
            Use an account that belongs to you. Keep your password private.
          </p>
        </div>
      </section>

      <footer className="auth-footer">
        <span>
          © {new Date().getFullYear()} MAGNETRA Engineering Academy
        </span>
        <span>BUILT FOR CURIOUS MINDS</span>
      </footer>
    </main>
  );
}
