import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, Award, BookOpen, Boxes,
  Calculator, Check, ChevronRight, Clock3, Cpu, GraduationCap,
  Layers3, LockKeyhole, LogOut, Menu, Search, Save, ShieldCheck,
  Sparkles, Users, X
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

const PASSWORD_RESET_REDIRECT =
  'https://ravirajmahajan23-maker.github.io/magnetra-academy/';

const starterQuestions = Array.isArray(starterExam?.questions)
  ? starterExam.questions.filter((question) => question && typeof question === 'object')
  : [];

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

function normalizeModules(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((module) => module && typeof module === 'object')
    .map((module) => ({
      ...module,
      title: typeof module.title === 'string' ? module.title : 'Untitled module',
      description: typeof module.description === 'string' ? module.description : '',
      short: typeof module.short === 'string' ? module.short : '',
      topics: Array.isArray(module.topics)
        ? module.topics.filter((topic) => topic && typeof topic === 'object')
        : []
    }));
}

function hasUsableImageSource(source) {
  return typeof source === 'string' && source.trim().length > 0;
}

function safeDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : date.toLocaleDateString('en-IN');
}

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
  const [updatingStudentIds, setUpdatingStudentIds] = useState([]);

  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizSaving, setQuizSaving] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [savedScores, setSavedScores] = useState([]);
  const [scoresLoading, setScoresLoading] = useState(false);

  const [globalNotice, setGlobalNotice] = useState('');

  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [recoveryComplete, setRecoveryComplete] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');

  // Request IDs prevent old asynchronous requests from replacing newer state.
  const profileRequestRef = useRef(0);
  const modulesRequestRef = useRef(0);
  const studentsRequestRef = useRef(0);
  const scoresRequestRef = useRef(0);
  const studentUpdateLocksRef = useRef(new Set());
  const quizSaveLockRef = useRef(false);
  const loginInProgressRef = useRef(false);
  const recoveryModeRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      profileRequestRef.current += 1;
      modulesRequestRef.current += 1;
      studentsRequestRef.current += 1;
      scoresRequestRef.current += 1;
    };
  }, []);

  const fetchProfile = useCallback(async (currentSession) => {
    if (!supabase || !currentSession?.user?.id) {
      setProfile(null);
      setSession(null);
      return {
        success: false,
        message: 'A valid login session could not be found.'
      };
    }

    const requestId = ++profileRequestRef.current;
    const isLatestRequest = () =>
      mountedRef.current && requestId === profileRequestRef.current;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, role, is_active, created_at')
        .eq('id', currentSession.user.id)
        .maybeSingle();

      if (!isLatestRequest()) {
        return { success: false, stale: true, message: 'A newer account request replaced this one.' };
      }

      // A temporary database/network failure is not proof that the account is invalid.
      if (error) {
        setSession(currentSession);
        setProfile(null);
        const message = `Could not load your account profile: ${error.message}`;
        setGlobalNotice(message);
        return { success: false, message };
      }

      if (!data) {
        const message = 'Your account profile could not be found. Contact the site owner.';
        profileRequestRef.current += 1;
        setSession(null);
        setProfile(null);
        setGlobalNotice(message);
        await supabase.auth.signOut();
        return { success: false, message };
      }

      if (data.is_active !== true) {
        const message = 'This account is currently inactive. Contact the site owner.';
        profileRequestRef.current += 1;
        setSession(null);
        setProfile(null);
        setGlobalNotice(message);
        await supabase.auth.signOut();
        return { success: false, message };
      }

      if (!['owner', 'student'].includes(data.role)) {
        const message = 'This account has an invalid access role. Contact the site owner.';
        profileRequestRef.current += 1;
        setSession(null);
        setProfile(null);
        setGlobalNotice(message);
        await supabase.auth.signOut();
        return { success: false, message };
      }

      const safeProfile = {
        ...data,
        username:
          typeof data.username === 'string' && data.username.trim()
            ? data.username.trim()
            : 'User'
      };

      setSession(currentSession);
      setProfile(safeProfile);
      setGlobalNotice('');
      return { success: true, profile: safeProfile };
    } catch (error) {
      if (!isLatestRequest()) {
        return { success: false, stale: true, message: 'A newer account request replaced this one.' };
      }

      const message = error?.message || 'An unexpected error occurred while loading your account.';
      setSession(currentSession);
      setProfile(null);
      setGlobalNotice(message);
      return { success: false, message };
    }
  }, []);

  const refreshOwnerStatus = useCallback(async () => {
    if (!supabase) return { success: false };

    try {
      const { data, error } = await supabase.functions.invoke('owner-status');
      if (error) throw error;

      if (typeof data?.claimed === 'boolean') {
        setOwnerClaimed(data.claimed);
        return { success: true, claimed: data.claimed };
      }

      return { success: false };
    } catch (error) {
      // Owner-status availability should not prevent a returning user from logging in.
      setGlobalNotice((current) =>
        current || `Could not verify owner registration status: ${error?.message || 'Unknown error.'}`
      );
      return { success: false, message: error?.message };
    }
  }, []);

  const refreshModules = useCallback(async () => {
    if (!profile) {
      modulesRequestRef.current += 1;
      setModules([]);
      setModulesLoading(false);
      return { success: true, data: [] };
    }

    const requestId = ++modulesRequestRef.current;
    setModulesLoading(true);

    try {
      const result = await loadLearningModules({
        isOwner: profile.role === 'owner'
      });

      if (requestId !== modulesRequestRef.current || !mountedRef.current) {
        return { success: false, stale: true };
      }

      if (result?.error) {
        const message = `Module loading error: ${result.error.message || 'Unknown database error.'}`;
        setGlobalNotice(message);
        setModules([]);
        return { success: false, message };
      }

      const normalized = normalizeModules(result?.data);
      setModules(normalized);
      setGlobalNotice((current) =>
        current.startsWith('Module loading error:') ? '' : current
      );
      return { success: true, data: normalized };
    } catch (error) {
      if (requestId !== modulesRequestRef.current || !mountedRef.current) {
        return { success: false, stale: true };
      }

      const message = error?.message || 'Could not load learning modules.';
      setGlobalNotice(`Module loading error: ${message}`);
      setModules([]);
      return { success: false, message };
    } finally {
      if (requestId === modulesRequestRef.current && mountedRef.current) {
        setModulesLoading(false);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (profile) {
      refreshModules();
    } else {
      modulesRequestRef.current += 1;
      setModules([]);
      setModulesLoading(false);
    }
  }, [profile, refreshModules]);

  useEffect(() => {
    let alive = true;

    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!alive) return;

        if (event === 'PASSWORD_RECOVERY') {
          recoveryModeRef.current = true;
          profileRequestRef.current += 1;
          setPasswordRecovery(true);
          setRecoveryComplete(false);
          setRecoveryError('');
          setRecoverySuccess('');
          setSession(nextSession);
          setProfile(null);
          setLoading(false);
          return;
        }

        if (!nextSession || event === 'SIGNED_OUT') {
          profileRequestRef.current += 1;
          setSession(null);
          setProfile(null);
          setStudents([]);
          setModules([]);
          setSavedScores([]);
          setEditingTopic(false);
          return;
        }

        setSession(nextSession);

        // INITIAL_SESSION is loaded by start(). SIGNED_IN is loaded by handleLogin().
        // This avoids firing duplicate profile requests for our normal login flow.
        if (
          event !== 'INITIAL_SESSION' &&
          event !== 'SIGNED_IN' &&
          event !== 'TOKEN_REFRESHED' &&
          event !== 'USER_UPDATED'
        ) {
          return;
        }

        if (event === 'USER_UPDATED' && recoveryModeRef.current) return;
        if (event === 'SIGNED_IN' && loginInProgressRef.current) return;
        if (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') return;

        setProfile(null);
        setStudents([]);
        setSavedScores([]);
        setTimeout(() => {
          if (alive && !recoveryModeRef.current) {
            fetchProfile(nextSession);
          }
        }, 0);
      }
    );

    const start = async () => {
      try {
        await refreshOwnerStatus();

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!alive) return;

        if (data?.session && !recoveryModeRef.current) {
          await fetchProfile(data.session);
        } else if (!data?.session && !recoveryModeRef.current) {
          setSession(null);
          setProfile(null);
        }
      } catch (error) {
        if (alive) {
          setGlobalNotice(
            `Could not initialise authentication: ${error?.message || 'Unknown error.'}`
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    };

    start();

    return () => {
      alive = false;
      profileRequestRef.current += 1;
      authListener?.subscription?.unsubscribe();
    };
  }, [fetchProfile, refreshOwnerStatus]);

  useEffect(() => {
    if (!profile) return undefined;

    const context = gsap.context(() => {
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

    return () => context.revert();
  }, [page, selectedCategory, selectedTopic, profile]);

  // Do not leave the topic editor open when the user changes topic or leaves the page.
  useEffect(() => {
    setEditingTopic(false);
  }, [page, selectedTopic?.id, selectedTopic?.title, profile?.id]);

  const handlePasswordResetRequest = async ({ email } = {}) => {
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
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setRecoverySuccess('Your password has been changed successfully.');
      setRecoveryComplete(true);
      setNewPassword('');
      setConfirmNewPassword('');

      // Sign-out is attempted after a successful password change; a sign-out
      // failure must not incorrectly report that the password update failed.
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setGlobalNotice(`Password updated, but sign-out reported an error: ${signOutError.message}`);
      }
    } catch (error) {
      setRecoveryError(
        error?.message || 'Could not update your password. Please try again.'
      );
    } finally {
      setRecoveryBusy(false);
    }
  };

  const returnToLogin = async () => {
    if (supabase) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      } catch (error) {
        setGlobalNotice(error?.message || 'Could not complete sign-out.');
      }
    }

    recoveryModeRef.current = false;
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
    if (!supabase) {
      throw new Error('Authentication service is not configured.');
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        'register-student',
        { body: payload }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const username = String(payload?.username || '').trim();
      return {
        message: username
          ? `Student ID ${username} has been created. Return to Student Login to sign in.`
          : 'Student account has been created. Return to Student Login to sign in.'
      };
    } finally {
      setBusy(false);
    }
  };

  const handleOwnerClaim = async (payload) => {
    if (!supabase) {
      throw new Error('Authentication service is not configured.');
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        'claim-owner',
        { body: payload }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setOwnerClaimed(true);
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
  } = {}) => {
    if (!supabase) {
      throw new Error('Authentication service is not configured.');
    }

    if (!['owner', 'student'].includes(expectedRole)) {
      throw new Error('The requested login type is invalid.');
    }

    setBusy(true);
    loginInProgressRef.current = true;
    setProfile(null);
    setStudents([]);
    setSavedScores([]);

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

      const accessToken = data?.session?.access_token;
      const refreshToken = data?.session?.refresh_token;
      if (!accessToken || !refreshToken) {
        throw new Error('The login service returned an incomplete session. Please try again.');
      }

      const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken
      });

      if (sessionError) throw sessionError;
      if (!sessionData?.session?.user?.id) {
        throw new Error('The authentication session could not be established.');
      }

      const profileResult = await fetchProfile(sessionData.session);
      if (!profileResult.success) {
        throw new Error(profileResult.message || 'Could not load your account profile.');
      }

      if (profileResult.profile.role !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(
          expectedRole === 'owner'
            ? 'This account does not have owner access.'
            : 'This account does not have student access.'
        );
      }

      recoveryModeRef.current = false;
      setPasswordRecovery(false);
      setPage('home');
      setSelectedCategory(null);
      setSelectedTopic(null);
      setGlobalNotice('');
      return {};
    } finally {
      loginInProgressRef.current = false;
      setBusy(false);
    }
  };

  const loadStudents = useCallback(async () => {
    if (!supabase || profile?.role !== 'owner') {
      setStudents([]);
      setStudentLoading(false);
      return;
    }

    const requestId = ++studentsRequestRef.current;
    setStudentLoading(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, role, is_active, created_at')
        .order('created_at', { ascending: false });

      if (requestId !== studentsRequestRef.current || !mountedRef.current) return;

      if (error) {
        setGlobalNotice(`Could not load student accounts: ${error.message}`);
        return;
      }

      setStudents(Array.isArray(data) ? data.filter((student) => student && typeof student === 'object') : []);
    } catch (error) {
      if (requestId === studentsRequestRef.current && mountedRef.current) {
        setGlobalNotice(`Could not load student accounts: ${error?.message || 'Unknown error.'}`);
      }
    } finally {
      if (requestId === studentsRequestRef.current && mountedRef.current) {
        setStudentLoading(false);
      }
    }
  }, [profile]);

  const loadScores = useCallback(async () => {
    if (!supabase || !profile?.id) {
      setSavedScores([]);
      setScoresLoading(false);
      return;
    }

    const requestId = ++scoresRequestRef.current;
    setScoresLoading(true);

    try {
      const { data, error } = await supabase
        .from('practice_results')
        .select('id, quiz_id, score, total, created_at')
        .eq('student_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(8);

      if (requestId !== scoresRequestRef.current || !mountedRef.current) return;

      if (error) {
        setGlobalNotice(`Could not load saved practice results: ${error.message}`);
        return;
      }

      setSavedScores(Array.isArray(data) ? data : []);
    } catch (error) {
      if (requestId === scoresRequestRef.current && mountedRef.current) {
        setGlobalNotice(`Could not load saved practice results: ${error?.message || 'Unknown error.'}`);
      }
    } finally {
      if (requestId === scoresRequestRef.current && mountedRef.current) {
        setScoresLoading(false);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) return;

    if (page === 'students' && profile.role === 'owner') {
      loadStudents();
    }

    if (page === 'home') {
      loadScores();
    }
  }, [page, profile, loadStudents, loadScores]);

  const toggleStudent = async (student) => {
    if (
      !supabase ||
      profile?.role !== 'owner' ||
      !student?.id ||
      student.role === 'owner' ||
      studentUpdateLocksRef.current.has(student.id)
    ) {
      return;
    }

    const studentId = student.id;
    const nextStatus = !student.is_active;
    studentUpdateLocksRef.current.add(studentId);
    setUpdatingStudentIds((current) => [...current, studentId]);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ is_active: nextStatus })
        .eq('id', studentId)
        .eq('role', 'student')
        .select('id, is_active')
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error('The account was not updated. Check your owner permissions and refresh the list.');
      }

      setStudents((list) =>
        list.map((item) =>
          item.id === studentId
            ? { ...item, is_active: data.is_active }
            : item
        )
      );
      setGlobalNotice('');
    } catch (error) {
      setGlobalNotice(`Could not update student account: ${error?.message || 'Unknown error.'}`);
    } finally {
      studentUpdateLocksRef.current.delete(studentId);
      setUpdatingStudentIds((current) => current.filter((id) => id !== studentId));
    }
  };

  const logout = async () => {
    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }

      profileRequestRef.current += 1;
      modulesRequestRef.current += 1;
      studentsRequestRef.current += 1;
      scoresRequestRef.current += 1;
      setSession(null);
      setProfile(null);
      setSelectedCategory(null);
      setSelectedTopic(null);
      setModules([]);
      setStudents([]);
      setSavedScores([]);
      setQuizAnswers({});
      setQuizSubmitted(false);
      setQuizResult(null);
      setSearch('');
      setEditingTopic(false);
      setMobileNav(false);
      setPage('home');
      setGlobalNotice('');
    } catch (error) {
      setGlobalNotice(`Could not sign out: ${error?.message || 'Unknown error.'}`);
    }
  };

  const startCategory = (category) => {
    setSelectedCategory(category);
    setSelectedTopic(null);
    setEditingTopic(false);
    setPage('learn');
    setSearch('');
  };

  const openTopic = (topic) => {
    setSelectedTopic(topic);
    setEditingTopic(false);
    setPage('topic');
  };

  const backFromTopic = () => {
    setEditingTopic(false);
    setPage('learn');
  };

  const saveQuiz = async (score) => {
    if (quizSaveLockRef.current) return;

    quizSaveLockRef.current = true;
    setQuizSaving(true);

    let message = 'Your result could not be saved.';

    try {
      if (!supabase || !profile?.id) {
        message = 'Your result is displayed, but it was not saved because you are not signed in.';
      } else if (starterQuestions.length === 0) {
        message = 'Your result is displayed, but the quiz has no valid questions to save.';
      } else {
        const { error } = await supabase
          .from('practice_results')
          .insert({
            student_id: profile.id,
            quiz_id: starterExam.id,
            score,
            total: starterQuestions.length,
            answers: quizAnswers
          });

        if (error) {
          message = `Your result is shown, but could not be saved: ${error.message}`;
        } else {
          message = 'Your practice result has been saved to your account.';
        }
      }
    } catch (error) {
      message = `Your result is shown, but could not be saved: ${error?.message || 'Unknown error.'}`;
    } finally {
      setQuizResult({
        score,
        total: starterQuestions.length,
        message
      });
      setQuizSaving(false);
      quizSaveLockRef.current = false;
    }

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

    return modules.filter((category) => {
      const topicText = category.topics
        .map((topic) => String(topic.title || ''))
        .join(' ');
      const searchableText = `${category.title} ${category.description} ${topicText}`;
      return searchableText.toLowerCase().includes(query);
    });
  }, [search, modules]);

  const currentCategory = useMemo(() => {
    if (!selectedCategory) return null;

    return modules.find((item) => {
      if (selectedCategory.id != null && item.id != null) {
        return String(item.id) === String(selectedCategory.id);
      }
      return item.title === selectedCategory.title;
    }) || null;
  }, [modules, selectedCategory]);

  const currentTopic = useMemo(() => {
    if (!currentCategory || !selectedTopic) return null;

    return currentCategory.topics.find((item) => {
      if (selectedTopic.id != null && item.id != null) {
        return String(item.id) === String(selectedTopic.id);
      }
      return item.title === selectedTopic.title;
    }) || null;
  }, [currentCategory, selectedTopic]);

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
            {recoveryComplete ? <Check size={25} /> : <LockKeyhole size={25} />}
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
              <label htmlFor="recovery-new-password" style={{ display: 'block', fontSize: '13px', marginBottom: '8px' }}>
                New password
              </label>

              <input
                id="recovery-new-password"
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

              <label htmlFor="recovery-confirm-password" style={{ display: 'block', fontSize: '13px', marginBottom: '8px' }}>
                Confirm new password
              </label>

              <input
                id="recovery-confirm-password"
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
              onClick={returnToLogin}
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
              Back to Login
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
          <button
            type="button"
            className="mobile-close"
            onClick={() => setMobileNav(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="side-nav" aria-label="Main navigation">
          <button
            type="button"
            className={page === 'home' ? 'active' : ''}
            onClick={() => {
              setPage('home');
              setMobileNav(false);
            }}
          >
            <Activity size={17} /> Overview
          </button>

          <button
            type="button"
            className={page === 'transformerx' ? 'active' : ''}
            onClick={() => {
              setPage('transformerx');
              setMobileNav(false);
            }}
          >
            <Calculator size={17} /> Transformer Calculation
          </button>

          <button
            type="button"
            className={page === 'learn' || page === 'topic' ? 'active' : ''}
            onClick={() => {
              setPage('learn');
              setSelectedCategory(null);
              setSelectedTopic(null);
              setEditingTopic(false);
              setMobileNav(false);
            }}
          >
            <BookOpen size={17} /> Learning modules
          </button>

          <button
            type="button"
            className={page === 'exams' ? 'active' : ''}
            onClick={() => {
              startQuiz();
              setMobileNav(false);
            }}
          >
            <Award size={17} /> Practice exam
          </button>

          <button
            type="button"
            className={page === 'practical' ? 'active' : ''}
            onClick={() => {
              setPage('practical');
              setMobileNav(false);
            }}
          >
            <GraduationCap size={17} /> Practical exam
          </button>

          <button
            type="button"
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
                type="button"
                className={page === 'modules' ? 'active' : ''}
                onClick={() => {
                  setPage('modules');
                  setMobileNav(false);
                }}
              >
                <Layers3 size={17} /> Module Manager
              </button>

              <button
                type="button"
                className={page === 'students' ? 'active' : ''}
                onClick={() => {
                  setPage('students');
                  setMobileNav(false);
                }}
              >
                <Users size={17} /> Student accounts
              </button>

              <button
                type="button"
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
            type="button"
            onClick={() => {
              setPage('learn');
              setSelectedCategory(null);
              setSelectedTopic(null);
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
          <button type="button" title="Sign out" aria-label="Sign out" onClick={logout}>
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {mobileNav && (
        <button
          type="button"
          className="nav-scrim"
          onClick={() => setMobileNav(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-area">
        <header className="main-topbar">
          <button
            type="button"
            className="mobile-menu"
            onClick={() => setMobileNav(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>

          <div className="breadcrumb">
            <span>MAGNETRA</span>
            <ChevronRight size={14} />
            <b>
              {page === 'transformerx'
                ? 'Transformer Calculation'
                : page === 'topic'
                  ? currentTopic?.title || 'Learning topic'
                  : page === 'learn'
                    ? currentCategory?.title || 'Learning modules'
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
          <div className="global-notice" role="alert">
            <span>{globalNotice}</span>
            <button type="button" onClick={() => setGlobalNotice('')} aria-label="Dismiss notice">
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
                      : `${profile.username}.`}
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
                  type="button"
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
                type="button"
                className="text-button"
                onClick={() => {
                  setPage('learn');
                  setSelectedCategory(null);
                  setSelectedTopic(null);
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
                {modules.map((category, index) => {
                  const Icon = categoryIcons[category.icon] || BookOpen;

                  return (
                    <button
                      type="button"
                      className={`category-card ${category.color || 'blue'} animate-in`}
                      key={category.id ?? `${category.title}-${index}`}
                      onClick={() => startCategory(category)}
                    >
                      <div className="card-topline">
                        <span className="card-icon"><Icon size={19} /></span>
                        <span className="card-number">{category.number ?? ''}</span>
                      </div>
                      <h3>{category.title}</h3>
                      <p>{category.short || category.description}</p>
                      <div className="card-foot">
                        <span>{category.topics.length} learning topics</span>
                        <span className="arrow-circle"><ArrowRight size={16} /></span>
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
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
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
                    aria-label="Search modules and topics"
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
                    {filteredCategories.map((category, index) => {
                      const Icon = categoryIcons[category.icon] || BookOpen;

                      return (
                        <button
                          type="button"
                          className={`category-card ${category.color || 'blue'} animate-in`}
                          key={category.id ?? `${category.title}-${index}`}
                          onClick={() => startCategory(category)}
                        >
                          <div className="card-topline">
                            <span className="card-icon"><Icon size={19} /></span>
                            <span className="card-number">{category.number ?? ''}</span>
                          </div>
                          <h3>{category.title}</h3>
                          <p>{category.description || category.short}</p>
                          <div className="card-foot">
                            <span>{category.topics.length} topics</span>
                            <span className="arrow-circle"><ArrowRight size={16} /></span>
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
                  type="button"
                  className="back-link animate-in"
                  onClick={() => {
                    setSelectedCategory(null);
                    setSelectedTopic(null);
                    setSearch('');
                  }}
                >
                  <ArrowLeft size={15} /> All learning modules
                </button>

                <div className="module-banner animate-in">
                  <div>
                    <span className="module-tag">
                      MODULE {currentCategory.number ?? ''}
                    </span>
                    <h2>{currentCategory.title}</h2>
                    <p>{currentCategory.description || currentCategory.short}</p>
                  </div>
                  <div className="module-count">
                    <b>{currentCategory.topics.length}</b>
                    <span>TOPICS</span>
                  </div>
                </div>

                {currentCategory.topics.length === 0 ? (
                  <div className="empty-state">This module does not contain any topics yet.</div>
                ) : (
                  <div className="topic-list">
                    {currentCategory.topics.map((topic, index) => (
                      <button
                        type="button"
                        className="topic-row animate-in"
                        key={topic.id ?? `${topic.title}-${index}`}
                        onClick={() => openTopic(topic)}
                      >
                        <span className="topic-index">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="topic-row-main">
                          <b>{topic.title || 'Untitled topic'}</b>
                          <small>{topic.definition || ''}</small>
                        </span>
                        <span className="topic-open"><ArrowRight size={17} /></span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {page === 'topic' && currentTopic && currentCategory && (
          <section className="page-content topic-page">
            <button type="button" className="back-link animate-in" onClick={backFromTopic}>
              <ArrowLeft size={15} /> Back to {currentCategory.title || 'modules'}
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
                isOwner
                onCancel={() => setEditingTopic(false)}
                onSaved={async () => {
                  await refreshModules();
                  setEditingTopic(false);
                }}
              />
            )}

            <div className="topic-header animate-in">
              <div className="eyebrow">
                {currentCategory.title?.toUpperCase() || 'LEARNING TOPIC'}
              </div>
              <h1>{currentTopic.title || 'Untitled topic'}</h1>
              <p>{currentTopic.definition || ''}</p>
              {Number.isFinite(Number(currentTopic.points)) && Number(currentTopic.points) > 0 && (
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

            {(
              hasUsableImageSource(currentTopic.figure?.src) ||
              (Array.isArray(currentTopic.images) && currentTopic.images.some((image) =>
                image && hasUsableImageSource(image.src)
              ))
            ) && (
              <section className="topic-figure-panel animate-in">
                {currentTopic.figure && hasUsableImageSource(currentTopic.figure.src) && (
                  <>
                    <div className="topic-figure-heading">
                      <span className="module-tag">TECHNICAL DIAGRAM</span>
                      <h3>{currentTopic.figure.title || 'Technical diagram'}</h3>
                      <p>{currentTopic.figure.caption || ''}</p>
                    </div>
                    <div className="topic-figure-image">
                      <img
                        src={currentTopic.figure.src.trim()}
                        alt={currentTopic.figure.title || currentTopic.title || 'Technical diagram'}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  </>
                )}

                {Array.isArray(currentTopic.images) && currentTopic.images
                  .filter((image) => image && hasUsableImageSource(image.src))
                  .map((image, index) => (
                    <div className="topic-figure-image" key={image.id ?? `${image.src}-${index}`}>
                      {image.title && <h3>{image.title}</h3>}
                      <img
                        src={image.src.trim()}
                        alt={image.title || currentTopic.title || 'Topic image'}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                      />
                      {image.caption && <p>{image.caption}</p>}
                    </div>
                  ))}
              </section>
            )}

            <div className="topic-content-grid">
              {getTopicSections(currentTopic).map((section, index) => {
                const content = section.content;
                const isList = section.type === 'list' || Array.isArray(content);
                const listItems = (Array.isArray(content) ? content : [content])
                  .filter((item) => item !== null && item !== undefined && String(item).trim());

                return (
                  <div
                    className={`info-card animate-in ${isList && listItems.length > 4 ? 'wide' : ''}`}
                    key={`${section.id ?? section.title}-${index}`}
                  >
                    <div className="info-card-heading">
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <h3>{section.title}</h3>
                    </div>

                    {isList ? (
                      <ul className="clean-list">
                        {listItems.map((item, itemIndex) => (
                          <li key={itemIndex}>
                            <Check size={14} />
                            {String(item)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>{String(content ?? '')}</p>
                    )}
                  </div>
                );
              })}
            </div>

            {getTopicSections(currentTopic).length === 0 && (
              <div className="empty-state">This topic does not have lesson content yet.</div>
            )}

            <div className="topic-next-row animate-in">
              <div>
                <span className="eyebrow">KEEP LEARNING</span>
                <p>Continue to the next topic in this module.</p>
              </div>
              <button
                type="button"
                className="primary-button"
                disabled={currentCategory.topics.length === 0}
                onClick={() => {
                  const index = currentCategory.topics.findIndex((topic) => {
                    if (currentTopic.id != null && topic.id != null) {
                      return String(topic.id) === String(currentTopic.id);
                    }
                    return topic.title === currentTopic.title;
                  });

                  if (index >= 0 && currentCategory.topics.length > 0) {
                    openTopic(currentCategory.topics[(index + 1) % currentCategory.topics.length]);
                  }
                }}
              >
                Next topic <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}

        {page === 'topic' && (!currentTopic || !currentCategory) && (
          <section className="page-content">
            <div className="empty-state">
              This topic is no longer available. Return to the learning modules and select a topic again.
            </div>
            <button
              type="button"
              className="back-link"
              onClick={() => {
                setPage('learn');
                setSelectedCategory(null);
                setSelectedTopic(null);
              }}
            >
              <ArrowLeft size={15} /> Back to learning modules
            </button>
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
                    (student) => student.role === 'student' && student.is_active === true
                  ).length}
                </b>
              </div>
              <div>
                <span>SUSPENDED</span>
                <b>
                  {students.filter(
                    (student) => student.role === 'student' && student.is_active !== true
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
                <button type="button" className="outline-button" onClick={loadStudents} disabled={studentLoading}>
                  {studentLoading ? 'Refreshing...' : 'Refresh list'}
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
                        .map((student) => {
                          const isUpdating = updatingStudentIds.includes(student.id);

                          return (
                            <tr key={student.id}>
                              <td><b>{student.username || 'Unknown student'}</b></td>
                              <td>{safeDate(student.created_at)}</td>
                              <td>
                                <span className={`status-pill ${student.is_active === true ? 'active' : 'inactive'}`}>
                                  {student.is_active === true ? 'Active' : 'Suspended'}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="table-action"
                                  disabled={isUpdating}
                                  onClick={() => toggleStudent(student)}
                                >
                                  {isUpdating
                                    ? 'Updating...'
                                    : student.is_active === true
                                      ? 'Suspend'
                                      : 'Reactivate'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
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
  const score = starterQuestions.reduce(
    (total, question, index) =>
      total + (Number.isInteger(answers[index]) && answers[index] === question.correct ? 1 : 0),
    0
  );

  const allAnswered = starterQuestions.length > 0 && starterQuestions.every(
    (question, index) => {
      const answer = answers[index];
      const options = Array.isArray(question.options) ? question.options : [];
      return Number.isInteger(answer) && answer >= 0 && answer < options.length;
    }
  );

  const answeredCount = starterQuestions.reduce(
    (count, question, index) => {
      const options = Array.isArray(question.options) ? question.options : [];
      const answer = answers[index];
      return count + (Number.isInteger(answer) && answer >= 0 && answer < options.length ? 1 : 0);
    },
    0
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
          <h2>{starterExam?.title || 'Transformer fundamentals'}</h2>
          <p>{starterExam?.description || ''}</p>
        </div>
        <div className="exam-meta">
          <span><BookOpen size={14} />{starterQuestions.length} questions</span>
          <span><Clock3 size={14} />Self-paced</span>
        </div>
      </div>

      {starterQuestions.length === 0 ? (
        <div className="empty-state">The practice quiz is not available yet.</div>
      ) : !result ? (
        <div className="question-stack">
          {starterQuestions.map((question, index) => {
            const options = Array.isArray(question.options) ? question.options : [];

            return (
              <div className="question-card animate-in" key={question.id ?? `question-${index}`}>
                <div className="question-top">
                  <span>QUESTION {String(index + 1).padStart(2, '0')}</span>
                  <span>1 MARK</span>
                </div>
                <h3>{question.q || 'Question text unavailable'}</h3>
                <div className="option-grid">
                  {options.map((option, optionIndex) => (
                    <button
                      type="button"
                      className={`option-button ${answers[index] === optionIndex ? 'selected' : ''}`}
                      key={`${index}-${optionIndex}`}
                      disabled={submitted || saving}
                      onClick={() => {
                        if (submitted || saving) return;
                        setAnswers((current) => ({
                          ...current,
                          [index]: optionIndex
                        }));
                      }}
                    >
                      <span className="option-letter">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      {String(option)}
                      {answers[index] === optionIndex && <Check size={15} />}
                    </button>
                  ))}
                </div>
                {submitted && (
                  <p className="answer-explanation">{question.explanation || ''}</p>
                )}
              </div>
            );
          })}

          <div className="exam-submit-row">
            <span>
              {answeredCount} of {starterQuestions.length} answered
            </span>
            <button
              type="button"
              className="primary-button"
              disabled={!allAnswered || saving || submitted}
              onClick={() => {
                if (!allAnswered || saving || submitted) return;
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
            <h2>
              {result.total > 0
                ? `${Math.round((result.score / result.total) * 100)}% score`
                : 'No score available'}
            </h2>
            <p>{result.message || 'Your attempt has been recorded.'}</p>
            <div className="result-actions">
              <button type="button" className="primary-button" onClick={onReset}>
                Try again <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="result-review">
            {starterQuestions.map((question, index) => (
              <div key={question.id ?? `review-${index}`}>
                <span className={Number.isInteger(answers[index]) && answers[index] === question.correct ? 'correct' : 'incorrect'}>
                  {Number.isInteger(answers[index]) && answers[index] === question.correct ? 'CORRECT' : 'REVIEW'}
                </span>
                <b>{question.q || 'Question text unavailable'}</b>
                <p>{question.explanation || ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function getTopicSections(topic) {
  if (!topic || typeof topic !== 'object') return [];

  const isNonEmpty = (value) => {
    if (Array.isArray(value)) {
      return value.some((item) => item !== null && item !== undefined && String(item).trim());
    }
    return value !== null && value !== undefined && String(value).trim().length > 0;
  };

  if (Array.isArray(topic.sections)) {
    const customSections = topic.sections
      .filter((section) => section && typeof section === 'object')
      .map((section) => ({
        ...section,
        title: typeof section.title === 'string' ? section.title.trim() : '',
        content: Array.isArray(section.content)
          ? section.content.filter((item) => item !== null && item !== undefined && String(item).trim())
          : section.content
      }))
      .filter((section) => section.title && isNonEmpty(section.content));

    if (customSections.length > 0) return customSections;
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
  ].filter((section) => isNonEmpty(section.content));
}

