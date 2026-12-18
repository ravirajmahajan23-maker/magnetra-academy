import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, Award, BookOpen, Boxes,
  Calculator, Check, ChevronRight, CircleHelp, Clock3, Cpu,
  GraduationCap, Layers3, LogOut, Menu, Search, Save, ShieldCheck,
  Sparkles, Users, X, LockKeyhole
} from 'lucide-react';
import { gsap } from 'gsap';

import AuthScreen from './components/AuthScreen.jsx';
import PracticalExam from './components/PracticalExam.jsx';
import Notes from './components/Notes.jsx';
import ThreeHero from './components/ThreeHero.jsx';
import ModuleManager from './components/ModuleManager.jsx';
import TopicEditor from './components/TopicEditor.jsx';
import { starterExam } from './data/course.js';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { loadLearningModules } from './lib/learningModules.js';

const categoryIcons = {
  activity: Activity,
  box: Boxes,
  layers: Layers3,
  sparkles: Sparkles,
  workflow: Cpu,
  calculator: Calculator,
  BookOpen,
  Activity,
  Boxes,
  Layers3,
  Cpu,
  Calculator
};

const PASSWORD_RESET_REDIRECT =
  'https://ravirajmahajan23-maker.github.io/magnetra-academy/';

export default function App() {
  const [session, setSession] = useState(null);
  const [editingTopic, setEditingTopic] = useState(false);
  const [profile, setProfile] = useState(null);
  const [ownerClaimed, setOwnerClaimed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);

  const [modules, setModules] = useState([]);
  const [modulesLoading, setModulesLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

  const [students, setStudents] = useState([]);
  const [studentLoading, setStudentLoading] = useState(false);

  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizSaving, setQuizSaving] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [savedScores, setSavedScores] = useState([]);

  const [globalNotice, setGlobalNotice] = useState('');

  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [recoveryComplete, setRecoveryComplete] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');

  const fetchProfile = useCallback(async (currentSession) => {
    if (!supabase || !currentSession?.user?.id) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, role, is_active, created_at')
      .eq('id', currentSession.user.id)
      .single();

    if (error || !data || !data.is_active) {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);

      setGlobalNotice(
        data && !data.is_active
          ? 'This account is currently inactive. Contact the site owner.'
          : 'Could not load your account profile. Check the database setup.'
      );

      return;
    }

    setSession(currentSession);
    setProfile(data);
  }, []);

  const refreshOwnerStatus = useCallback(async () => {
    if (!supabase) return;

    const { data } = await supabase.functions.invoke('owner-status');

    if (typeof data?.claimed === 'boolean') {
      setOwnerClaimed(data.claimed);
    }
  }, []);

  const refreshModules = useCallback(async () => {
    if (!profile) {
      setModules([]);
      return;
    }

    setModulesLoading(true);

    try {
      const result = await loadLearningModules({
        isOwner: profile.role === 'owner'
      });

      if (result.error) {
        setGlobalNotice(`Module loading error: ${result.error.message}`);
        setModules([]);
      } else {
        setModules(result.data || []);
      }
    } catch (error) {
      setGlobalNotice(error?.message || 'Could not load learning modules.');
      setModules([]);
    } finally {
      setModulesLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    if (profile) {
      refreshModules();
    } else {
      setModules([]);
    }
  }, [profile, refreshModules]);

  useEffect(() => {
    let alive = true;

    const start = async () => {
      if (!supabase) {
        if (alive) setLoading(false);
        return;
      }

      await refreshOwnerStatus();

      const {
        data: { session: currentSession }
      } = await supabase.auth.getSession();

      if (currentSession && alive) {
        await fetchProfile(currentSession);
      }

      if (alive) setLoading(false);
    };

    start();

    const { data: listener } = supabase?.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!alive) return;

        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecovery(true);
          setRecoveryComplete(false);
          setRecoveryError('');
          setRecoverySuccess('');
          setSession(nextSession);
          setProfile(null);
          setLoading(false);
          return;
        }

        setSession(nextSession);

        if (nextSession) {
          setTimeout(() => {
            if (alive) fetchProfile(nextSession);
          }, 0);
        } else {
          setProfile(null);
          setStudents([]);
          setModules([]);
        }
      }
    ) || { data: { subscription: null } };

    return () => {
      alive = false;
      listener?.subscription?.unsubscribe();
    };
  }, [fetchProfile, refreshOwnerStatus]);

  useEffect(() => {
    if (!profile) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.animate-in',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.055,
          ease: 'power2.out',
          clearProps: 'all'
        }
      );
    });

    return () => ctx.revert();
  }, [page, selectedCategory, selectedTopic, profile]);

  const handlePasswordResetRequest = async ({ email }) => {
    if (!supabase) {
      throw new Error('Authentication service is not configured.');
    }

    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail) {
      throw new Error('Please enter your registered email address.');
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        { redirectTo: PASSWORD_RESET_REDIRECT }
      );

      if (error) throw error;

      return {
        message: 'If an account exists with this email, a recovery link will be sent.'
      };
    } finally {
      setBusy(false);
    }
  };

  const handleNewPasswordSubmit = async (event) => {
    event.preventDefault();

    setRecoveryError('');
    setRecoverySuccess('');

    if (newPassword.length < 10) {
      setRecoveryError('Password must contain at least 10 characters.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setRecoveryError('The passwords do not match.');
      return;
    }

    if (!supabase) {
      setRecoveryError('Authentication service is not configured.');
      return;
    }

    setRecoveryBusy(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      setRecoverySuccess('Your password has been changed successfully.');
      setRecoveryComplete(true);
      setNewPassword('');
      setConfirmNewPassword('');

      await supabase.auth.signOut();
    } catch (error) {
      setRecoveryError(
        error?.message || 'Could not update your password. Please try again.'
      );
    } finally {
      setRecoveryBusy(false);
    }
  };

  const returnToStudentLogin = async () => {
    if (supabase) await supabase.auth.signOut();

    setPasswordRecovery(false);
    setRecoveryComplete(false);
    setNewPassword('');
    setConfirmNewPassword('');
    setRecoveryError('');
    setRecoverySuccess('');
    setProfile(null);
    setSession(null);
  };

  const handleStudentRegister = async (payload) => {
    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'register-student',
        { body: payload }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      return {
        message: `Student ID ${payload.username} has been created. Return to Student Login to sign in.`
      };
    } finally {
      setBusy(false);
    }
  };

  const handleOwnerClaim = async (payload) => {
    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'claim-owner',
        { body: payload }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      await refreshOwnerStatus();

      return {
        message: 'The single owner account is now registered. Owner registration is closed. Sign in using Owner Login.'
      };
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async ({
    username,
    password,
    captchaToken,
    expectedRole
  }) => {
    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke('login', {
        body: { username, password, captchaToken }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.profile?.role !== expectedRole) {
        throw new Error(
          expectedRole === 'owner'
            ? 'This is not the owner account. Use Student Login.'
            : 'This is the owner account. Use Owner Login.'
        );
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
      });

      if (sessionError) throw sessionError;

      await fetchProfile({
        user: data.user,
        ...data.session
      });

      setPage('home');
      setGlobalNotice('');

      return {};
    } finally {
      setBusy(false);
    }
  };

  const loadStudents = useCallback(async () => {
    if (!supabase || profile?.role !== 'owner') return;

    setStudentLoading(true);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, role, is_active, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      setGlobalNotice(error.message);
    } else {
      setStudents(data || []);
    }

    setStudentLoading(false);
  }, [profile]);

  const loadScores = useCallback(async () => {
    if (!supabase || !profile) return;

    const { data } = await supabase
      .from('practice_results')
      .select('id, quiz_id, score, total, created_at')
      .eq('student_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(8);

    setSavedScores(data || []);
  }, [profile]);

  useEffect(() => {
    if (page === 'students' && profile?.role === 'owner') {
      loadStudents();
    }

    if (profile && page === 'home') {
      loadScores();
    }
  }, [page, profile, loadStudents, loadScores]);

  const toggleStudent = async (student) => {
    if (!supabase || profile?.role !== 'owner' || student.role === 'owner') {
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ is_active: !student.is_active })
      .eq('id', student.id);

    if (error) {
      setGlobalNotice(error.message);
    } else {
      setStudents((list) =>
        list.map((item) =>
          item.id === student.id
            ? { ...item, is_active: !student.is_active }
            : item
        )
      );
    }
  };

  const logout = async () => {
    await supabase?.auth.signOut();
    setSelectedCategory(null);
    setSelectedTopic(null);
    setModules([]);
    setPage('home');
  };

  const startCategory = (category) => {
    setSelectedCategory(category);
    setSelectedTopic(null);
    setPage('learn');
    setSearch('');
  };

  const openTopic = (topic) => {
    setSelectedTopic(topic);
    setPage('topic');
  };

  const backFromTopic = () => setPage('learn');

  const saveQuiz = async (score) => {
    setQuizSaving(true);

    let message = '';

    if (supabase && profile) {
      const { error } = await supabase
        .from('practice_results')
        .insert({
          student_id: profile.id,
          quiz_id: starterExam.id,
          score,
          total: starterExam.questions.length,
          answers: quizAnswers
        });

      if (error) {
        message = `Your result is shown, but could not be saved: ${error.message}`;
      } else {
        message = 'Your practice result has been saved to your account.';
      }
    }

    setQuizResult({
      score,
      total: starterExam.questions.length,
      message
    });

    setQuizSaving(false);
    await loadScores();
  };

  const startQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizResult(null);
    setPage('exams');
  };

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return modules;

    return modules.filter((category) =>
      `${category.title} ${category.description || ''} ${category.topics
        .map((topic) => topic.title)
        .join(' ')}`
        .toLowerCase()
        .includes(query)
    );
  }, [search, modules]);

  const currentCategory =
    modules.find((item) => item.id === selectedCategory?.id) ||
    selectedCategory;

  const currentTopic =
    currentCategory?.topics?.find(
      (item) => item.id && item.id === selectedTopic?.id
    ) ||
    currentCategory?.topics?.find(
      (item) => item.title === selectedTopic?.title
    ) ||
    selectedTopic;

  const topicModelVariant =
    currentCategory?.id === 'theory'
      ? 'theory'
      : currentCategory?.id === 'parts'
        ? 'construction'
        : 'overview';

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader-mark"><Activity size={26} /></div>
        <span>INITIALISING MAGNETRA</span>
      </div>
    );
  }

  if (passwordRecovery) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: '#050b15',
          color: '#eaf2ff',
          fontFamily: 'inherit'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '440px',
            padding: '36px 28px',
            border: '1px solid rgba(120,180,220,0.2)',
            borderRadius: '18px',
            background: '#0b1422',
            boxShadow: '0 20px 70px rgba(0,0,0,0.35)'
          }}
        >
          <div
            style={{
              width: '52px',
              height: '52px',
              display: 'grid',
              placeItems: 'center',
              borderRadius: '14px',
              background: 'rgba(40,190,220,0.12)',
              color: '#42d5ed',
              marginBottom: '22px'
            }}
          >
            {recoveryComplete
              ? <Check size={25} />
              : <LockKeyhole size={25} />}
          </div>

          <div
            style={{
              color: '#42d5ed',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '2px',
              marginBottom: '10px'
            }}
          >
            MAGNETRA ENGINEERING ACADEMY
          </div>

          <h1 style={{ fontSize: '27px', margin: '0 0 12px' }}>
            {recoveryComplete ? 'Password updated' : 'Create a new password'}
          </h1>

          <p style={{ color: '#a6b5c9', lineHeight: 1.7, marginBottom: '24px' }}>
            {recoveryComplete
              ? 'Your password has been changed. You can now sign in using your new password.'
              : 'Enter your new password below. Use at least 10 characters.'}
          </p>

          {!recoveryComplete && (
            <form onSubmit={handleNewPasswordSubmit}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px' }}>
                New password
              </label>

              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                required
                minLength={10}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '14px',
                  marginBottom: '18px',
                  borderRadius: '9px',
                  border: '1px solid #31445c',
                  background: '#07101d',
                  color: '#ffffff',
                  fontSize: '15px',
                  outlineColor: '#42d5ed'
                }}
              />

              <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px' }}>
                Confirm new password
              </label>

              <input
                type="password"
                value={confirmNewPassword}
                onChange={(event) => setConfirmNewPassword(event.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                required
                minLength={10}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '14px',
                  marginBottom: '18px',
                  borderRadius: '9px',
                  border: '1px solid #31445c',
                  background: '#07101d',
                  color: '#ffffff',
                  fontSize: '15px',
                  outlineColor: '#42d5ed'
                }}
              />

              {recoveryError && (
                <p role="alert" style={{ color: '#ff8585', fontSize: '13px', lineHeight: 1.5 }}>
                  {recoveryError}
                </p>
              )}

              <button
                type="submit"
                disabled={recoveryBusy}
                style={{
                  width: '100%',
                  padding: '14px',
                  border: 0,
                  borderRadius: '9px',
                  background: '#22b8d2',
                  color: '#03101a',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: recoveryBusy ? 'wait' : 'pointer',
                  opacity: recoveryBusy ? 0.7 : 1
                }}
              >
                {recoveryBusy ? 'Updating password...' : 'Update password'}
              </button>
            </form>
          )}

          {recoveryComplete && (
            <p role="status" style={{ color: '#69dfad', fontSize: '14px', lineHeight: 1.6 }}>
              {recoverySuccess}
            </p>
          )}

          {recoveryComplete && (
            <button
              type="button"
              onClick={returnToStudentLogin}
              style={{
                width: '100%',
                padding: '14px',
                marginTop: '12px',
                border: 0,
                borderRadius: '9px',
                background: '#22b8d2',
                color: '#03101a',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Back to Student Login
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <AuthScreen
        ownerClaimed={ownerClaimed}
        onStudentRegister={handleStudentRegister}
        onLogin={handleLogin}
        onOwnerClaim={handleOwnerClaim}
        onPasswordResetRequest={handlePasswordResetRequest}
        busy={busy}
        backendReady={isSupabaseConfigured}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark"><Activity size={20} /></span>
          <span>
            <strong>MAGNETRA</strong>
            <small>ENGINEERING ACADEMY</small>
          </span>
          <button className="mobile-close" onClick={() => setMobileNav(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="side-nav">
          <button
            className={page === 'home' ? 'active' : ''}
            onClick={() => {
              setPage('home');
              setMobileNav(false);
            }}
          >
            <Activity size={17} /> Overview
          </button>

          <button
            className={page === 'transformerx' ? 'active' : ''}
            onClick={() => {
              setPage('transformerx');
              setMobileNav(false);
            }}
          >
            <Calculator size={17} /> Transformer Calculation
          </button>

          <button
            className={page === 'learn' || page === 'topic' ? 'active' : ''}
            onClick={() => {
              setPage('learn');
              setSelectedCategory(null);
              setSelectedTopic(null);
              setMobileNav(false);
            }}
          >
            <BookOpen size={17} /> Learning modules
          </button>

          <button
            className={page === 'exams' ? 'active' : ''}
            onClick={() => {
              startQuiz();
              setMobileNav(false);
            }}
          >
            <Award size={17} /> Practice exam
          </button>

          <button
            className={page === 'practical' ? 'active' : ''}
            onClick={() => {
              setPage('practical');
              setMobileNav(false);
            }}
          >
            <GraduationCap size={17} /> Practical exam
          </button>

          <button
            className={page === 'notes' ? 'active' : ''}
            onClick={() => {
              setPage('notes');
              setMobileNav(false);
            }}
          >
            <BookOpen size={17} /> Notes
          </button>

          {profile.role === 'owner' && (
            <>
              <div className="sidebar-label owner-label">OWNER CONTROL</div>

              <button
                className={page === 'modules' ? 'active' : ''}
                onClick={() => {
                  setPage('modules');
                  setMobileNav(false);
                }}
              >
                <Layers3 size={17} /> Module Manager
              </button>

              <button
                className={page === 'students' ? 'active' : ''}
                onClick={() => {
                  setPage('students');
                  setMobileNav(false);
                }}
              >
                <Users size={17} /> Student accounts
              </button>

              <button
                className={page === 'owner-info' ? 'active' : ''}
                onClick={() => {
                  setPage('owner-info');
                  setMobileNav(false);
                }}
              >
                <ShieldCheck size={17} /> Owner security
              </button>
            </>
          )}
        </nav>

        <div className="sidebar-bottom-card">
          <div className="mini-orbit"><span /><span /><span /></div>
          <b>Keep exploring.</b>
          <p>Build strong fundamentals, one concept at a time.</p>
          <button
            onClick={() => {
              setPage('learn');
              setMobileNav(false);
            }}
          >
            Explore lessons <ArrowRight size={14} />
          </button>
        </div>

        <div className="sidebar-profile">
          <div className="avatar">
            {profile.username.slice(0, 1).toUpperCase()}
          </div>
          <div className="profile-text">
            <b>{profile.username}</b>
            <span>
              {profile.role === 'owner' ? 'Platform owner' : 'Student account'}
            </span>
          </div>
          <button title="Sign out" onClick={logout}>
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {mobileNav && (
        <button
          className="nav-scrim"
          onClick={() => setMobileNav(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-area">
        <header className="main-topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(true)}>
            <Menu size={20} />
          </button>

          <div className="breadcrumb">
            <span>MAGNETRA</span>
            <ChevronRight size={14} />
            <b>
              {page === 'transformerx'
                ? 'Transformer Calculation'
                : page === 'topic'
                  ? currentTopic?.title
                  : page === 'learn'
                    ? 'Learning modules'
                    : page === 'exams'
                      ? 'Practice exam'
                      : page === 'practical'
                        ? 'Practical exam'
                        : page === 'notes'
                          ? 'Study notes'
                          : page === 'modules'
                            ? 'Module Manager'
                            : page === 'students'
                              ? 'Student accounts'
                              : page === 'owner-info'
                                ? 'Owner security'
                                : 'Overview'}
            </b>
          </div>

          <div className="topbar-right">
            <span className="system-live"><i /> SYSTEM ONLINE</span>
            <div className="top-avatar">
              {profile.username.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {globalNotice && (
          <div className="global-notice">
            <span>{globalNotice}</span>
            <button onClick={() => setGlobalNotice('')}>
              <X size={15} />
            </button>
          </div>
        )}

        {page === 'home' && (
          <>
            <section className="welcome-row animate-in">
              <div>
                <div className="eyebrow">
                  YOUR LEARNING SPACE <span className="eyebrow-line" />
                </div>
                <h1>
                  {profile.role === 'owner'
                    ? 'Control your academy.'
                    : 'Welcome back, '}
                  <span>
                    {profile.role === 'owner'
                      ? 'Build the future.'
                      : profile.username + '.'}
                  </span>
                </h1>
                <p>
                  Explore engineering concepts with interactive models and
                  clear technical explanations.
                </p>
              </div>

              <div className="welcome-date">
                {new Date().toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </div>
            </section>

            <section className="hero-panel animate-in">
              <div className="hero-panel-copy">
                <div className="eyebrow light">
                  FEATURED LEARNING EXPERIENCE
                </div>
                <h2>
                  See the science.<br />
                  <span>Understand the system.</span>
                </h2>
                <p>
                  Explore the complete oil-filled power transformer in a live
                  3D scene. Rotate the model and examine its major external
                  components.
                </p>
                <button
                  className="primary-button"
                  onClick={() => modules[0] && startCategory(modules[0])}
                  disabled={!modules.length}
                >
                  Start learning <ArrowRight size={16} />
                </button>
                <div className="hero-metadata">
                  <span><i /> 3D MODEL ACTIVE</span>
                  <span>INTERACTIVE ENGINE</span>
                </div>
              </div>

              <div className="hero-panel-visual">
                <ThreeHero compact variant="overview" />
                <div className="model-caption">
                  <span className="caption-dot cyan" /> POWER TRANSFORMER
                  <span className="caption-dot orange" /> RADIATORS
                </div>
              </div>

              <div className="hero-glow" />
            </section>

            <section className="section-heading animate-in">
              <div>
                <div className="eyebrow">LEARNING PATH</div>
                <h2>Explore the modules</h2>
                <p>Explore the published learning modules.</p>
              </div>
              <button
                className="text-button"
                onClick={() => {
                  setPage('learn');
                  setSelectedCategory(null);
                }}
              >
                View all modules <ArrowRight size={15} />
              </button>
            </section>

            {modulesLoading ? (
              <div className="empty-state">Loading learning modules...</div>
            ) : modules.length === 0 ? (
              <div className="empty-state">
                No published learning modules are available yet.
              </div>
            ) : (
              <section className="category-grid">
                {modules.map((category) => {
                  const Icon = categoryIcons[category.icon] || BookOpen;

                  return (
                    <button
                      className={`category-card ${category.color || 'blue'} animate-in`}
                      key={category.id}
                      onClick={() => startCategory(category)}
                    >
                      <div className="card-topline">
                        <span className="card-icon"><Icon size={19} /></span>
                        <span className="card-number">{category.number}</span>
                      </div>
                      <h3>{category.title}</h3>
                      <p>{category.short || category.description}</p>
                      <div className="card-foot">
                        <span>{category.topics.length} learning topics</span>
                        <span className="arrow-circle"><ArrowUpRightIcon /></span>
                      </div>
                    </button>
                  );
                })}
              </section>
            )}

            <section className="bottom-stat-row animate-in">
              <div className="stat-box">
                <BookOpen size={18} />
                <div>
                  <b>
                    {modules.reduce(
                      (total, category) => total + category.topics.length,
                      0
                    )}+
                  </b>
                  <span>Structured topics</span>
                </div>
              </div>
              <div className="stat-box">
                <Boxes size={18} />
                <div><b>3D</b><span>Interactive models</span></div>
              </div>
              <div className="stat-box">
                <Award size={18} />
                <div>
                  <b>{savedScores.length}</b>
                  <span>Saved practice attempts</span>
                </div>
              </div>
            </section>
          </>
        )}

        {page === 'transformerx' && (
          <section
            className="page-content"
            style={{ padding: '12px', maxWidth: 'none' }}
          >
            <div
              style={{
                width: '100%',
                height: 'calc(100vh - 170px)',
                minHeight: '600px',
                overflow: 'hidden',
                borderRadius: '14px',
                background: '#ffffff',
                border: '1px solid rgba(120, 180, 220, 0.2)'
              }}
            >
              <iframe
                src="https://ravirajmahajan23-maker.github.io/transformerx/"
                title="Transformer Calculation"
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  display: 'block'
                }}
                allowFullScreen
              />
            </div>
          </section>
        )}

        {page === 'learn' && (
          <section className="page-content">
            <div className="page-intro animate-in">
              <div className="eyebrow">COURSE LIBRARY</div>
              <h1>Learning modules</h1>
              <p>
                Choose a subject area, then open a topic for detailed
                explanations and engineering formulas.
              </p>
            </div>

            {modulesLoading ? (
              <div className="empty-state">Loading learning modules...</div>
            ) : !currentCategory ? (
              <>
                <div className="search-bar animate-in">
                  <Search size={17} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search modules and topics..."
                  />
                  <span>{filteredCategories.length} MODULES</span>
                </div>

                {filteredCategories.length === 0 ? (
                  <div className="empty-state">
                    No published modules match your search.
                  </div>
                ) : (
                  <div className="category-grid learn-grid">
                    {filteredCategories.map((category) => {
                      const Icon = categoryIcons[category.icon] || BookOpen;

                      return (
                        <button
                          className={`category-card ${category.color || 'blue'} animate-in`}
                          key={category.id}
                          onClick={() => startCategory(category)}
                        >
                          <div className="card-topline">
                            <span className="card-icon"><Icon size={19} /></span>
                            <span className="card-number">{category.number}</span>
                          </div>
                          <h3>{category.title}</h3>
                          <p>{category.description || category.short}</p>
                          <div className="card-foot">
                            <span>{category.topics.length} topics</span>
                            <span className="arrow-circle"><ArrowUpRightIcon /></span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                <button
                  className="back-link animate-in"
                  onClick={() => {
                    setSelectedCategory(null);
                    setSelectedTopic(null);
                  }}
                >
                  <ArrowLeft size={15} /> All learning modules
                </button>

                <div className="module-banner animate-in">
                  <div>
                    <span className="module-tag">
                      MODULE {currentCategory.number}
                    </span>
                    <h2>{currentCategory.title}</h2>
                    <p>{currentCategory.description || currentCategory.short}</p>
                  </div>
                  <div className="module-count">
                    <b>{currentCategory.topics.length}</b>
                    <span>TOPICS</span>
                  </div>
                </div>

                <div className="topic-list">
                  {currentCategory.topics.map((topic, index) => (
                    <button
                      className="topic-row animate-in"
                      key={topic.id || topic.title}
                      onClick={() => openTopic(topic)}
                    >
                      <span className="topic-index">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="topic-row-main">
                        <b>{topic.title}</b>
                        <small>{topic.definition}</small>
                      </span>
                      <span className="topic-open"><ArrowRight size={17} /></span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {page === 'topic' && currentTopic && (
          <section className="page-content topic-page">
            <button className="back-link animate-in" onClick={backFromTopic}>
              <ArrowLeft size={15} /> Back to {currentCategory?.title || 'modules'}
            </button>
{profile.role === 'owner' && (
  <button
    type="button"
    className="primary-button"
    onClick={() => setEditingTopic((value) => !value)}
    style={{ margin: '14px 0' }}
  >
    {editingTopic ? <X size={16} /> : <Save size={16} />}
    {editingTopic ? 'Close editor' : 'Edit this topic'}
  </button>
)}

{profile.role === 'owner' && editingTopic && (
  <TopicEditor
    module={currentCategory}
    topic={currentTopic}
    isOwner={profile.role === 'owner'}
    onCancel={() => setEditingTopic(false)}
    onSaved={async () => {
      await refreshModules();
      setEditingTopic(false);
    }}
  />
)}
            <div className="topic-header animate-in">
              <div className="eyebrow">
                {currentCategory?.title?.toUpperCase() || 'LEARNING TOPIC'}
              </div>
              <h1>{currentTopic.title}</h1>
              <p>{currentTopic.definition}</p>
              {Number(currentTopic.points) > 0 && (
                <span className="module-tag">
                  {currentTopic.points} POINTS
                </span>
              )}
            </div>

            <div className="topic-model-panel animate-in">
              <div>
                <span className="module-tag">VISUAL EXPLORATION</span>
                <h3>
                  {topicModelVariant === 'theory'
                    ? 'Magnetic core and windings'
                    : topicModelVariant === 'construction'
                      ? 'Exploded transformer assembly'
                      : 'Complete power transformer'}
                </h3>
                <p>
                  {topicModelVariant === 'theory'
                    ? 'Examine the magnetic core, primary winding and secondary winding. The animated flux lines illustrate the magnetic path through the core.'
                    : topicModelVariant === 'construction'
                      ? 'Explore the transformer assembly with its major components separated to show how the parts fit together.'
                      : 'Explore the external arrangement of an oil-filled power transformer, including its tank, radiators, conservator and bushings.'}
                </p>
                <div className="model-legend">
                  {topicModelVariant === 'theory' ? (
                    <>
                      <span><i className="legend-cyan" /> Magnetic core</span>
                      <span><i className="legend-orange" /> Primary winding</span>
                      <span><i className="legend-blue" /> Secondary winding</span>
                    </>
                  ) : topicModelVariant === 'construction' ? (
                    <>
                      <span><i className="legend-cyan" /> Core assembly</span>
                      <span><i className="legend-orange" /> Windings</span>
                      <span><i className="legend-blue" /> Tank and fittings</span>
                    </>
                  ) : (
                    <>
                      <span><i className="legend-cyan" /> Main tank</span>
                      <span><i className="legend-orange" /> Radiators</span>
                      <span><i className="legend-blue" /> Bushings</span>
                    </>
                  )}
                </div>
              </div>

              <div className="topic-model">
                <ThreeHero compact variant={topicModelVariant} />
              </div>
            </div>

            {(currentTopic.figure || currentTopic.images?.length > 0) && (
              <section className="topic-figure-panel animate-in">
                {currentTopic.figure && (
                  <>
                    <div className="topic-figure-heading">
                      <span className="module-tag">TECHNICAL DIAGRAM</span>
                      <h3>{currentTopic.figure.title}</h3>
                      <p>{currentTopic.figure.caption}</p>
                    </div>
                    <div className="topic-figure-image">
                      <img
                        src={currentTopic.figure.src}
                        alt={currentTopic.figure.title || currentTopic.title}
                        loading="lazy"
                      />
                    </div>
                  </>
                )}

                {currentTopic.images?.map((image, index) => (
                  <div className="topic-figure-image" key={`${image.src}-${index}`}>
                    {image.title && <h3>{image.title}</h3>}
                    <img
                      src={image.src}
                      alt={image.title || currentTopic.title}
                      loading="lazy"
                    />
                    {image.caption && <p>{image.caption}</p>}
                  </div>
                ))}
              </section>
            )}

           <div className="topic-content-grid">
  {getTopicSections(currentTopic).map((section, index) => {
    const content = section.content;
    const isList =
      section.type === 'list' || Array.isArray(content);

    return (
      <div
        className={`info-card animate-in ${
          isList && Array.isArray(content) && content.length > 4
            ? 'wide'
            : ''
        }`}
        key={section.id || `${section.title}-${index}`}
      >
        <div className="info-card-heading">
          <span>{String(index + 1).padStart(2, '0')}</span>
          <h3>{section.title}</h3>
        </div>

        {isList ? (
          <ul className="clean-list">
            {(Array.isArray(content) ? content : [content])
              .filter((item) => String(item).trim())
              .map((item, itemIndex) => (
                <li key={itemIndex}>
                  <Check size={14} />
                  {item}
                </li>
              ))}
          </ul>
        ) : (
          <p>{content}</p>
        )}
      </div>
    );
  })}
</div>
                <ol className="working-steps">
                  {currentTopic.working?.map((step, index) => (
                    <li key={`${step}-${index}`}>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {currentTopic.formula && (
                <div className="formula-card wide animate-in">
                  <div className="eyebrow">KEY EQUATION</div>
                  <div className="formula-value">{currentTopic.formula}</div>
                  <p>
                    Check the definition of every symbol and use consistent SI
                    units before substituting values.
                  </p>
                </div>
              )}

              {currentTopic.applications?.length > 0 && (
                <div className="info-card animate-in">
                  <div className="info-card-heading">
                    <span>05</span><h3>Applications</h3>
                  </div>
                  <ul className="clean-list">
                    {currentTopic.applications.map((item, index) => (
                      <li key={`${item}-${index}`}><Check size={14} />{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {currentTopic.advantages?.length > 0 && (
                <div className="info-card animate-in">
                  <div className="info-card-heading">
                    <span>06</span><h3>Advantages</h3>
                  </div>
                  <ul className="clean-list">
                    {currentTopic.advantages.map((item, index) => (
                      <li key={`${item}-${index}`}><Check size={14} />{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {currentTopic.disadvantages?.length > 0 && (
                <div className="info-card wide animate-in">
                  <div className="info-card-heading">
                    <span>07</span><h3>Limitations / precautions</h3>
                  </div>
                  <ul className="clean-list two-col">
                    {currentTopic.disadvantages.map((item, index) => (
                      <li key={`${item}-${index}`}><CircleHelp size={14} />{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="topic-next-row animate-in">
              <div>
                <span className="eyebrow">KEEP LEARNING</span>
                <p>Continue to the next topic in this module.</p>
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  const index = currentCategory.topics.findIndex(
                    (topic) =>
                      (topic.id && topic.id === currentTopic.id) ||
                      topic.title === currentTopic.title
                  );

                  if (index >= 0 && currentCategory.topics.length > 0) {
                    openTopic(
                      currentCategory.topics[
                        (index + 1) % currentCategory.topics.length
                      ]
                    );
                  }
                }}
              >
                Next topic <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}

        {page === 'modules' && profile.role === 'owner' && (
          <section className="page-content">
            {modulesLoading ? (
              <div className="empty-state">Loading learning modules...</div>
            ) : (
              <ModuleManager
                modules={modules}
                onRefresh={refreshModules}
              />
            )}
          </section>
        )}

        {page === 'exams' && (
          <PracticeExam
            answers={quizAnswers}
            setAnswers={setQuizAnswers}
            submitted={quizSubmitted}
            setSubmitted={setQuizSubmitted}
            result={quizResult}
            saving={quizSaving}
            onSubmit={saveQuiz}
            onReset={() => {
              setQuizAnswers({});
              setQuizSubmitted(false);
              setQuizResult(null);
            }}
          />
        )}

        {page === 'practical' && (
          <PracticalExam
            profile={profile}
            supabase={supabase}
          />
        )}

        {page === 'notes' && (
          <Notes
            profile={profile}
            supabase={supabase}
          />
        )}

        {page === 'students' && profile.role === 'owner' && (
          <section className="page-content">
            <div className="page-intro animate-in">
              <div className="eyebrow">OWNER CONTROL</div>
              <h1>Student accounts</h1>
              <p>
                View registered accounts and suspend or reactivate student
                access.
              </p>
            </div>

            <div className="admin-stats">
              <div>
                <span>REGISTERED ACCOUNTS</span>
                <b>{students.filter((student) => student.role === 'student').length}</b>
              </div>
              <div>
                <span>ACTIVE STUDENTS</span>
                <b>
                  {students.filter(
                    (student) => student.role === 'student' && student.is_active
                  ).length}
                </b>
              </div>
              <div>
                <span>SUSPENDED</span>
                <b>
                  {students.filter(
                    (student) => student.role === 'student' && !student.is_active
                  ).length}
                </b>
              </div>
            </div>

            <div className="admin-table-card animate-in">
              <div className="table-heading">
                <div>
                  <h3>Registered students</h3>
                  <p>Account status is stored in the database.</p>
                </div>
                <button className="outline-button" onClick={loadStudents}>
                  Refresh list
                </button>
              </div>

              {studentLoading ? (
                <div className="empty-state">Loading student accounts…</div>
              ) : students.filter((student) => student.role === 'student').length === 0 ? (
                <div className="empty-state">
                  No student accounts have been registered yet.
                </div>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>USER ID</th>
                        <th>REGISTERED</th>
                        <th>STATUS</th>
                        <th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students
                        .filter((student) => student.role === 'student')
                        .map((student) => (
                          <tr key={student.id}>
                            <td><b>{student.username}</b></td>
                            <td>
                              {new Date(student.created_at).toLocaleDateString('en-IN')}
                            </td>
                            <td>
                              <span className={`status-pill ${student.is_active ? 'active' : 'inactive'}`}>
                                {student.is_active ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td>
                              <button
                                className="table-action"
                                onClick={() => toggleStudent(student)}
                              >
                                {student.is_active ? 'Suspend' : 'Reactivate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {page === 'owner-info' && profile.role === 'owner' && (
          <section className="page-content">
            <div className="page-intro animate-in">
              <div className="eyebrow">OWNER CONTROL</div>
              <h1>Owner security</h1>
              <p>
                Important information about the one-time owner account and
                platform access.
              </p>
            </div>

            <div className="security-card animate-in">
              <div className="security-badge"><ShieldCheck size={23} /></div>
              <div>
                <h3>Single owner account claimed</h3>
                <p>
                  The public owner setup endpoint only permits the first
                  successful claim. The database stores one owner user ID.
                  The setup key is checked on the server and must never be
                  placed in frontend code.
                </p>
                <span className="status-pill active">OWNER ACCOUNT ACTIVE</span>
              </div>
            </div>

            <div className="info-card animate-in">
              <div className="info-card-heading">
                <span>01</span><h3>Owner login remains enabled</h3>
              </div>
              <p>
                The one-time <b>owner registration</b> closes permanently
                after setup, but the Owner Login option remains visible.
                This is necessary so you can sign in again after logging out
                or changing devices.
              </p>
            </div>

            <div className="info-card animate-in">
              <div className="info-card-heading">
                <span>02</span><h3>Keep setup credentials private</h3>
              </div>
              <p>
                Store your owner setup key and password somewhere secure
                with your parent/guardian's help. Never send them to anyone
                or commit them to GitHub.
              </p>
            </div>
          </section>
        )}

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} MAGNETRA ENGINEERING ACADEMY</span>
          <span>LEARN WITH CURIOSITY <Sparkles size={12} /></span>
        </footer>
      </main>
    </div>
  );
}

function ArrowUpRightIcon() {
  return <ArrowRight size={16} />;
}
function getTopicSections(topic) {
  if (Array.isArray(topic.sections) && topic.sections.length > 0) {
    return topic.sections
      .filter((section) => section.title?.trim())
      .filter((section) => {
        const content = section.content;
        return Array.isArray(content)
          ? content.some((item) => String(item).trim())
          : String(content || '').trim();
      });
  }

  return [
    { title: 'Definition', type: 'text', content: topic.definition },
    { title: 'Necessity / Purpose', type: 'text', content: topic.purpose },
    { title: 'Construction', type: 'text', content: topic.construction },
    { title: 'Working Principle', type: 'list', content: topic.working },
    { title: 'Formula', type: 'text', content: topic.formula },
    { title: 'Applications', type: 'list', content: topic.applications },
    { title: 'Advantages', type: 'list', content: topic.advantages },
    { title: 'Disadvantages', type: 'list', content: topic.disadvantages }
  ].filter((section) => {
    const content = section.content;
    return Array.isArray(content)
      ? content.length > 0
      : String(content || '').trim().length > 0;
  });
}
function InfoCard({ number, title, text }) {
  return (
    <div className="info-card animate-in">
      <div className="info-card-heading">
        <span>{number}</span><h3>{title}</h3>
      </div>
      <p>{text || 'This section will be expanded with verified lesson content.'}</p>
    </div>
  );
}

function PracticeExam({
  answers,
  setAnswers,
  submitted,
  setSubmitted,
  result,
  saving,
  onSubmit,
  onReset
}) {
  const score = starterExam.questions.reduce(
    (total, question, index) =>
      total + (answers[index] === question.correct ? 1 : 0),
    0
  );

  const allAnswered = starterExam.questions.every(
    (_question, index) => answers[index] !== undefined
  );

  return (
    <section className="page-content exam-page">
      <div className="page-intro animate-in">
        <div className="eyebrow">PRACTICE ZONE</div>
        <h1>Test your understanding.</h1>
        <p>
          Attempt this short transformer fundamentals practice quiz.
          Your result is saved to your student account.
        </p>
      </div>

      <div className="exam-banner animate-in">
        <div className="exam-icon"><Award size={22} /></div>
        <div>
          <span className="module-tag">STARTER PRACTICE</span>
          <h2>{starterExam.title}</h2>
          <p>{starterExam.description}</p>
        </div>
        <div className="exam-meta">
          <span><BookOpen size={14} />{starterExam.questions.length} questions</span>
          <span><Clock3 size={14} />Self-paced</span>
        </div>
      </div>

      {!result ? (
        <div className="question-stack">
          {starterExam.questions.map((question, index) => (
            <div className="question-card animate-in" key={question.q}>
              <div className="question-top">
                <span>QUESTION {String(index + 1).padStart(2, '0')}</span>
                <span>1 MARK</span>
              </div>
              <h3>{question.q}</h3>
              <div className="option-grid">
                {question.options.map((option, optionIndex) => (
                  <button
                    type="button"
                    className={`option-button ${answers[index] === optionIndex ? 'selected' : ''}`}
                    key={option}
                    onClick={() =>
                      !submitted &&
                      setAnswers((current) => ({
                        ...current,
                        [index]: optionIndex
                      }))
                    }
                  >
                    <span className="option-letter">
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    {option}
                    {answers[index] === optionIndex && <Check size={15} />}
                  </button>
                ))}
              </div>
              {submitted && (
                <p className="answer-explanation">{question.explanation}</p>
              )}
            </div>
          ))}

          <div className="exam-submit-row">
            <span>
              {Object.keys(answers).length} of {starterExam.questions.length} answered
            </span>
            <button
              className="primary-button"
              disabled={!allAnswered || saving}
              onClick={() => {
                setSubmitted(true);
                onSubmit(score);
              }}
            >
              {saving ? 'Saving result…' : 'Submit answers'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="result-card animate-in">
          <div className="result-circle">
            <b>{result.score}/{result.total}</b>
            <span>MARKS</span>
          </div>

          <div className="result-copy">
            <div className="eyebrow">PRACTICE COMPLETED</div>
            <h2>{Math.round((result.score / result.total) * 100)}% score</h2>
            <p>{result.message || 'Your attempt has been recorded.'}</p>
            <div className="result-actions">
              <button className="primary-button" onClick={onReset}>
                Try again <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="result-review">
            {starterExam.questions.map((question, index) => (
              <div key={question.q}>
                <span className={answers[index] === question.correct ? 'correct' : 'incorrect'}>
                  {answers[index] === question.correct ? 'CORRECT' : 'REVIEW'}
                </span>
                <b>{question.q}</b>
                <p>{question.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
