import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Award, BookOpen, Boxes, Calculator, Check, ChevronRight, CircleHelp, Clock3, Cpu, GraduationCap, Layers3, LogOut, Menu, Search, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { gsap } from 'gsap';
import AuthScreen from './components/AuthScreen.jsx';
import ThreeHero from './components/ThreeHero.jsx';
import { courseCategories, starterExam } from './data/course.js';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';

const categoryIcons = { activity: Activity, box: Boxes, layers: Layers3, sparkles: Sparkles, workflow: Cpu, calculator: Calculator };

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ownerClaimed, setOwnerClaimed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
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

  const fetchProfile = useCallback(async (currentSession) => {
    if (!supabase || !currentSession?.user?.id) { setProfile(null); return; }
    const { data, error } = await supabase.from('profiles').select('id, username, role, is_active, created_at').eq('id', currentSession.user.id).single();
    if (error || !data || !data.is_active) {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      setGlobalNotice(data && !data.is_active ? 'This account is currently inactive. Contact the site owner.' : 'Could not load your account profile. Check the database setup.');
      return;
    }
    setSession(currentSession);
    setProfile(data);
  }, []);

  const refreshOwnerStatus = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.functions.invoke('owner-status');
    if (typeof data?.claimed === 'boolean') setOwnerClaimed(data.claimed);
  }, []);

  useEffect(() => {
    let alive = true;
    const start = async () => {
      if (!supabase) { if (alive) setLoading(false); return; }
      await refreshOwnerStatus();
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (currentSession) await fetchProfile(currentSession);
      if (alive) setLoading(false);
    };
    start();
    const { data: listener } = supabase?.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      if (nextSession) setTimeout(() => fetchProfile(nextSession), 0);
      else { setProfile(null); setStudents([]); }
    }) || { data: { subscription: null } };
    return () => { alive = false; listener?.subscription?.unsubscribe(); };
  }, [fetchProfile, refreshOwnerStatus]);

  useEffect(() => {
    if (!profile) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.animate-in', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.055, ease: 'power2.out', clearProps: 'all' });
    });
    return () => ctx.revert();
  }, [page, selectedCategory, selectedTopic, profile]);

  const handleStudentRegister = async (payload) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('register-student', { body: payload });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return { message: `Student ID ${payload.username} has been created. Return to Student Login to sign in.` };
    } finally { setBusy(false); }
  };

  const handleOwnerClaim = async (payload) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('claim-owner', { body: payload });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      await refreshOwnerStatus();
      return { message: 'The single owner account is now registered. Owner registration is closed. Sign in using Owner Login.' };
    } finally { setBusy(false); }
  };

  const handleLogin = async ({ username, password, captchaToken, expectedRole }) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('login', { body: { username, password, captchaToken } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.profile?.role !== expectedRole) {
        throw new Error(expectedRole === 'owner' ? 'This is not the owner account. Use Student Login.' : 'This is the owner account. Use Owner Login.');
      }
      const { error: sessionError } = await supabase.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
      if (sessionError) throw sessionError;
      await fetchProfile({ user: data.user, ...data.session });
      setPage('home');
      setGlobalNotice('');
      return {};
    } finally { setBusy(false); }
  };

  const loadStudents = useCallback(async () => {
    if (!supabase || profile?.role !== 'owner') return;
    setStudentLoading(true);
    const { data, error } = await supabase.from('profiles').select('id, username, role, is_active, created_at').order('created_at', { ascending: false });
    if (error) setGlobalNotice(error.message);
    else setStudents(data || []);
    setStudentLoading(false);
  }, [profile]);

  const loadScores = useCallback(async () => {
    if (!supabase || !profile) return;
    const { data } = await supabase.from('practice_results').select('id, quiz_id, score, total, created_at').eq('student_id', profile.id).order('created_at', { ascending: false }).limit(8);
    setSavedScores(data || []);
  }, [profile]);

  useEffect(() => {
    if (page === 'students' && profile?.role === 'owner') loadStudents();
    if (profile && page === 'home') loadScores();
  }, [page, profile, loadStudents, loadScores]);

  const toggleStudent = async (student) => {
    if (!supabase || profile?.role !== 'owner' || student.role === 'owner') return;
    const { error } = await supabase.from('profiles').update({ is_active: !student.is_active }).eq('id', student.id);
    if (error) setGlobalNotice(error.message);
    else setStudents((list) => list.map((item) => item.id === student.id ? { ...item, is_active: !item.is_active } : item));
  };

  const logout = async () => {
    await supabase?.auth.signOut();
    setSelectedCategory(null); setSelectedTopic(null); setPage('home');
  };

  const startCategory = (category) => { setSelectedCategory(category); setSelectedTopic(null); setPage('learn'); setSearch(''); };
  const openTopic = (topic) => { setSelectedTopic(topic); setPage('topic'); };
  const backFromTopic = () => setPage('learn');

  const saveQuiz = async (score) => {
    setQuizSaving(true);
    let message = '';
    if (supabase && profile) {
      const { error } = await supabase.from('practice_results').insert({ student_id: profile.id, quiz_id: starterExam.id, score, total: starterExam.questions.length, answers: quizAnswers });
      if (error) message = `Your result is shown, but could not be saved: ${error.message}`;
      else message = 'Your practice result has been saved to your account.';
    }
    setQuizResult({ score, total: starterExam.questions.length, message });
    setQuizSaving(false);
    await loadScores();
  };

  const startQuiz = () => { setQuizAnswers({}); setQuizSubmitted(false); setQuizResult(null); setPage('exams'); };

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return courseCategories;
    return courseCategories.filter((category) => `${category.title} ${category.description} ${category.topics.map((topic) => topic.title).join(' ')}`.toLowerCase().includes(query));
  }, [search]);

  if (loading) return <div className="loading-screen"><div className="loader-mark"><Activity size={26}/></div><span>INITIALISING MAGNETRA</span></div>;
  if (!profile) return <AuthScreen ownerClaimed={ownerClaimed} onStudentRegister={handleStudentRegister} onLogin={handleLogin} onOwnerClaim={handleOwnerClaim} busy={busy} backendReady={isSupabaseConfigured} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="sidebar-brand"><span className="brand-mark"><Activity size={20}/></span><span><strong>MAGNETRA</strong><small>ENGINEERING ACADEMY</small></span><button className="mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          <button className={page === 'home' ? 'active' : ''} onClick={() => { setPage('home'); setMobileNav(false); }}><Activity size={17}/> Overview</button>
          <button className={page === 'learn' || page === 'topic' ? 'active' : ''} onClick={() => { setPage('learn'); setSelectedCategory(null); setSelectedTopic(null); setMobileNav(false); }}><BookOpen size={17}/> Learning modules</button>
          <button className={page === 'exams' ? 'active' : ''} onClick={() => { startQuiz(); setMobileNav(false); }}><Award size={17}/> Practice exam</button>
          {profile.role === 'owner' && <>
            <div className="sidebar-label owner-label">OWNER CONTROL</div>
            <button className={page === 'students' ? 'active' : ''} onClick={() => { setPage('students'); setMobileNav(false); }}><Users size={17}/> Student accounts</button>
            <button className={page === 'owner-info' ? 'active' : ''} onClick={() => { setPage('owner-info'); setMobileNav(false); }}><ShieldCheck size={17}/> Owner security</button>
          </>}
        </nav>
        <div className="sidebar-bottom-card"><div className="mini-orbit"><span/><span/><span/></div><b>Keep exploring.</b><p>Build strong fundamentals, one concept at a time.</p><button onClick={() => { setPage('learn'); setMobileNav(false); }}>Explore lessons <ArrowRight size={14}/></button></div>
        <div className="sidebar-profile"><div className="avatar">{profile.username.slice(0, 1).toUpperCase()}</div><div className="profile-text"><b>{profile.username}</b><span>{profile.role === 'owner' ? 'Platform owner' : 'Student account'}</span></div><button title="Sign out" onClick={logout}><LogOut size={17}/></button></div>
      </aside>
      {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}

      <main className="main-area">
        <header className="main-topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20}/></button>
          <div className="breadcrumb"><span>MAGNETRA</span><ChevronRight size={14}/><b>{page === 'topic' ? selectedTopic?.title : page === 'learn' ? 'Learning modules' : page === 'exams' ? 'Practice exam' : page === 'students' ? 'Student accounts' : page === 'owner-info' ? 'Owner security' : 'Overview'}</b></div>
          <div className="topbar-right"><span className="system-live"><i/> SYSTEM ONLINE</span><div className="top-avatar">{profile.username.slice(0, 1).toUpperCase()}</div></div>
        </header>

        {globalNotice && <div className="global-notice"><span>{globalNotice}</span><button onClick={() => setGlobalNotice('')}><X size={15}/></button></div>}

        {page === 'home' && <>
          <section className="welcome-row animate-in"><div><div className="eyebrow">YOUR LEARNING SPACE <span className="eyebrow-line"/></div><h1>{profile.role === 'owner' ? 'Control your academy.' : 'Welcome back, '}<span>{profile.role === 'owner' ? 'Build the future.' : profile.username + '.'}</span></h1><p>Explore engineering concepts with interactive models and clear technical explanations.</p></div><div className="welcome-date">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' })}</div></section>
          <section className="hero-panel animate-in"><div className="hero-panel-copy"><div className="eyebrow light">FEATURED LEARNING EXPERIENCE</div><h2>See the science.<br/><span>Understand the system.</span></h2><p>Explore transformer construction in a live 3D scene. Rotate the model with your pointer and discover how the core and windings work together.</p><button className="primary-button" onClick={() => startCategory(courseCategories[0])}>Start learning <ArrowRight size={16}/></button><div className="hero-metadata"><span><i/> 3D MODEL ACTIVE</span><span>INTERACTIVE ENGINE</span></div></div><div className="hero-panel-visual"><ThreeHero compact/><div className="model-caption"><span className="caption-dot cyan"/> MAGNETIC CORE <span className="caption-dot orange"/> WINDINGS</div></div><div className="hero-glow"/></section>
          <section className="section-heading animate-in"><div><div className="eyebrow">LEARNING PATH</div><h2>Explore the modules</h2><p>Six core areas to build your transformer knowledge.</p></div><button className="text-button" onClick={() => { setPage('learn'); setSelectedCategory(null); }}>View all modules <ArrowRight size={15}/></button></section>
          <section className="category-grid">
            {courseCategories.map((category) => {
              const Icon = categoryIcons[category.icon] || BookOpen;
              return <button className={`category-card ${category.color} animate-in`} key={category.id} onClick={() => startCategory(category)}><div className="card-topline"><span className="card-icon"><Icon size={19}/></span><span className="card-number">{category.number}</span></div><h3>{category.title}</h3><p>{category.short}</p><div className="card-foot"><span>{category.topics.length} learning topics</span><span className="arrow-circle"><ArrowUpRightIcon/></span></div></button>;
            })}
          </section>
          <section className="bottom-stat-row animate-in"><div className="stat-box"><BookOpen size={18}/><div><b>{courseCategories.reduce((total, category) => total + category.topics.length, 0)}+</b><span>Structured topics</span></div></div><div className="stat-box"><Boxes size={18}/><div><b>3D</b><span>Interactive model</span></div></div><div className="stat-box"><Award size={18}/><div><b>{savedScores.length}</b><span>Saved practice attempts</span></div></div></section>
        </>}

        {page === 'learn' && <section className="page-content">
          <div className="page-intro animate-in"><div className="eyebrow">COURSE LIBRARY</div><h1>Learning modules</h1><p>Choose a subject area, then open a topic for detailed explanations and engineering formulas.</p></div>
          {!selectedCategory ? <>
            <div className="search-bar animate-in"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search modules and topics..."/><span>{filteredCategories.length} MODULES</span></div>
            <div className="category-grid learn-grid">{filteredCategories.map((category) => { const Icon = categoryIcons[category.icon] || BookOpen; return <button className={`category-card ${category.color} animate-in`} key={category.id} onClick={() => startCategory(category)}><div className="card-topline"><span className="card-icon"><Icon size={19}/></span><span className="card-number">{category.number}</span></div><h3>{category.title}</h3><p>{category.description}</p><div className="card-foot"><span>{category.topics.length} topics</span><span className="arrow-circle"><ArrowUpRightIcon/></span></div></button>; })}</div>
          </> : <>
            <button className="back-link animate-in" onClick={() => setSelectedCategory(null)}><ArrowLeft size={15}/> All learning modules</button>
            <div className="module-banner animate-in"><div><span className="module-tag">MODULE {selectedCategory.number}</span><h2>{selectedCategory.title}</h2><p>{selectedCategory.description}</p></div><div className="module-count"><b>{selectedCategory.topics.length}</b><span>TOPICS</span></div></div>
            <div className="topic-list">{selectedCategory.topics.map((topic, index) => <button className="topic-row animate-in" key={topic.title} onClick={() => openTopic(topic)}><span className="topic-index">{String(index + 1).padStart(2, '0')}</span><span className="topic-row-main"><b>{topic.title}</b><small>{topic.definition}</small></span><span className="topic-open"><ArrowRight size={17}/></span></button>)}</div>
          </>}
        </section>}

        {page === 'topic' && selectedTopic && <section className="page-content topic-page">
          <button className="back-link animate-in" onClick={backFromTopic}><ArrowLeft size={15}/> Back to {selectedCategory?.title || 'modules'}</button>
          <div className="topic-header animate-in"><div className="eyebrow">{selectedCategory?.title?.toUpperCase() || 'LEARNING TOPIC'}</div><h1>{selectedTopic.title}</h1><p>{selectedTopic.definition}</p></div>
          <div className="topic-model-panel animate-in"><div><span className="module-tag">VISUAL EXPLORATION</span><h3>Explore the transformer model</h3><p>Move your pointer across the model to change its viewing angle. This starter model illustrates a laminated core and two windings.</p><div className="model-legend"><span><i className="legend-cyan"/> Laminated core</span><span><i className="legend-orange"/> Primary winding</span><span><i className="legend-blue"/> Secondary winding</span></div></div><div className="topic-model"><ThreeHero compact/></div></div>
          <div className="topic-content-grid">
            <InfoCard number="01" title="Definition" text={selectedTopic.definition}/>
            <InfoCard number="02" title="Necessity / purpose" text={selectedTopic.purpose}/>
            <InfoCard number="03" title="Construction" text={selectedTopic.construction}/>
            <div className="info-card wide animate-in"><div className="info-card-heading"><span>04</span><h3>Working — step by step</h3></div><ol className="working-steps">{selectedTopic.working?.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, '0')}</span>{step}</li>)}</ol></div>
            {selectedTopic.formula && <div className="formula-card wide animate-in"><div className="eyebrow">KEY EQUATION</div><div className="formula-value">{selectedTopic.formula}</div><p>Check the definition of every symbol and use consistent SI units before substituting values.</p></div>}
            {selectedTopic.applications?.length > 0 && <div className="info-card animate-in"><div className="info-card-heading"><span>05</span><h3>Applications</h3></div><ul className="clean-list">{selectedTopic.applications.map((item) => <li key={item}><Check size={14}/>{item}</li>)}</ul></div>}
            {selectedTopic.advantages?.length > 0 && <div className="info-card animate-in"><div className="info-card-heading"><span>06</span><h3>Advantages</h3></div><ul className="clean-list">{selectedTopic.advantages.map((item) => <li key={item}><Check size={14}/>{item}</li>)}</ul></div>}
            {selectedTopic.disadvantages?.length > 0 && <div className="info-card wide animate-in"><div className="info-card-heading"><span>07</span><h3>Limitations / precautions</h3></div><ul className="clean-list two-col">{selectedTopic.disadvantages.map((item) => <li key={item}><CircleHelp size={14}/>{item}</li>)}</ul></div>}
          </div>
          <div className="topic-next-row animate-in"><div><span className="eyebrow">KEEP LEARNING</span><p>Continue to the next topic in this module.<
