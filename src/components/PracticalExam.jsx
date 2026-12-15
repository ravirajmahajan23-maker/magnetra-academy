
import { useCallback, useEffect, useState } from 'react';
import { Award, CalendarDays, CheckCircle2, Plus, Save } from 'lucide-react';

const emptyQuestion = () => ({
  question_text: '',
  options: ['', '', '', ''],
  correct_option: 0
});

const panelStyle = {
  background: '#0b1727',
  border: '1px solid rgba(120,180,220,0.18)',
  borderRadius: '14px',
  padding: '22px',
  marginBottom: '18px'
};

const fieldStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 14px',
  marginTop: '8px',
  marginBottom: '14px',
  borderRadius: '8px',
  border: '1px solid #30445d',
  background: '#07111e',
  color: '#eaf2ff',
  fontSize: '14px'
};

const buttonStyle = {
  border: 0,
  borderRadius: '8px',
  padding: '12px 18px',
  background: '#22b8d2',
  color: '#04121d',
  fontWeight: 700,
  cursor: 'pointer'
};

export default function PracticalExam({ profile, supabase }) {
  const isOwner = profile?.role === 'owner';

  const [exams, setExams] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [attempts, setAttempts] = useState([]);
  const [myAttempt, setMyAttempt] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examDate, setExamDate] = useState('');
  const [draftQuestions, setDraftQuestions] = useState(
    Array.from({ length: 10 }, emptyQuestion)
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadExams = useCallback(async () => {
    if (!supabase) return;

    setLoading(true);
    setError('');

    let query = supabase
      .from('practical_exams')
      .select('id, title, description, exam_date, status, created_at')
      .order('exam_date', { ascending: false });

    if (!isOwner) {
      query = query.eq('status', 'published');
    }

    const { data, error: loadError } = await query;

    if (loadError) {
      setError(loadError.message);
      setExams([]);
    } else {
      setExams(data || []);
    }

    setLoading(false);
  }, [supabase, isOwner]);

  const loadOwnerResults = useCallback(async () => {
    if (!isOwner || !exams.length) {
      setAttempts([]);
      return;
    }

    const { data, error: resultError } = await supabase
      .from('practical_attempts')
      .select('id, exam_id, student_id, score, total, submitted_at')
      .in('exam_id', exams.map((exam) => exam.id))
      .order('submitted_at', { ascending: false });

    if (resultError) {
      setError(resultError.message);
      return;
    }

    const studentIds = [...new Set((data || []).map((item) => item.student_id))];

    let students = [];

    if (studentIds.length) {
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, username')
        .in('id', studentIds);

      if (profileError) {
        setError(profileError.message);
        return;
      }

      students = profiles || [];
    }

    setAttempts(
      (data || []).map((attempt) => ({
        ...attempt,
        username:
          students.find((student) => student.id === attempt.student_id)
            ?.username || 'Student'
      }))
    );
  }, [supabase, isOwner, exams]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  useEffect(() => {
    loadOwnerResults();
  }, [loadOwnerResults]);

  const updateQuestion = (index, field, value) => {
    setDraftQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index
          ? { ...question, [field]: value }
          : question
      )
    );
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setDraftQuestions((current) =>
      current.map((question, index) =>
        index === questionIndex
          ? {
              ...question,
              options: question.options.map((option, i) =>
                i === optionIndex ? value : option
              )
            }
          : question
      )
    );
  };

  const createExam = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!title.trim() || !examDate) {
      setError('Enter an exam title and Saturday date.');
      return;
    }

    const dateCheck = new Date(`${examDate}T12:00:00`);

    if (dateCheck.getDay() !== 6) {
      setError('Please select a Saturday for the practical exam.');
      return;
    }

    const incomplete = draftQuestions.findIndex(
      (question) =>
        !question.question_text.trim() ||
        question.options.some((option) => !option.trim())
    );

    if (incomplete !== -1) {
      setError(`Please complete Question ${incomplete + 1} and all four options.`);
      return;
    }

    setSaving(true);

    try {
      const { data: exam, error: examError } = await supabase
        .from('practical_exams')
        .insert({
          title: title.trim(),
          description: description.trim(),
          exam_date: examDate,
          status: 'published',
          created_by: profile.id
        })
        .select()
        .single();

      if (examError) throw examError;

      const questionRows = draftQuestions.map((question, index) => ({
        exam_id: exam.id,
        question_text: question.question_text.trim(),
        options: question.options.map((option) => option.trim()),
        question_order: index + 1
      }));

      const { data: insertedQuestions, error: questionError } = await supabase
        .from('practical_questions')
        .insert(questionRows)
        .select('id');

      if (questionError) throw questionError;

      const answerRows = insertedQuestions.map((question, index) => ({
        question_id: question.id,
        correct_option: draftQuestions[index].correct_option
      }));

      const { error: answerError } = await supabase
        .from('practical_answer_keys')
        .insert(answerRows);

      if (answerError) throw answerError;

      setTitle('');
      setDescription('');
      setExamDate('');
      setDraftQuestions(Array.from({ length: 10 }, emptyQuestion));
      setMessage('Practical exam published successfully.');
      await loadExams();
    } catch (err) {
      setError(
        `${err.message || 'Could not create the exam.'} If a partial exam was created, check the exam list before retrying.`
      );
    } finally {
      setSaving(false);
    }
  };

  const openExam = async (exam) => {
    setSelectedExam(exam);
    setQuestions([]);
    setAnswers({});
    setMyAttempt(null);
    setMessage('');
    setError('');

    const { data, error: questionError } = await supabase
      .from('practical_questions')
      .select('id, question_text, options, question_order')
      .eq('exam_id', exam.id)
      .order('question_order');

    if (questionError) {
      setError(questionError.message);
      return;
    }

    setQuestions(data || []);

    if (!isOwner) {
      const { data: attempt, error: attemptError } = await supabase
        .from('practical_attempts')
        .select('id, score, total, submitted_at')
        .eq('exam_id', exam.id)
        .eq('student_id', profile.id)
        .maybeSingle();

      if (attemptError) {
        setError(attemptError.message);
      } else {
        setMyAttempt(attempt);
      }
    }
  };

  const submitExam = async () => {
    setError('');
    setMessage('');

    if (questions.length !== 10) {
      setError('This exam does not contain exactly 10 questions.');
      return;
    }

    if (Object.keys(answers).length !== 10) {
      setError('Please answer all 10 questions before submitting.');
      return;
    }

    setSaving(true);

    try {
      const { data, error: submitError } = await supabase.rpc(
        'submit_practical_exam',
        {
          p_exam_id: selectedExam.id,
          p_answers: answers
        }
      );

      if (submitError) throw submitError;
      if (!data?.success) throw new Error('The exam could not be submitted.');

      setMyAttempt({
        score: data.score,
        total: data.total,
        submitted_at: new Date().toISOString()
      });

      setMessage('Your practical exam has been submitted and your result saved.');
    } catch (err) {
      setError(err.message || 'Could not submit the exam.');
    } finally {
      setSaving(false);
    }
  };

  const closeExam = () => {
    setSelectedExam(null);
    setQuestions([]);
    setAnswers({});
    setMyAttempt(null);
    setMessage('');
    setError('');
  };

  return (
    <section className="page-content">
      <div className="page-intro animate-in">
        <div className="eyebrow">WEEKLY ASSESSMENT</div>
        <h1>Practical Exam</h1>
        <p>
          Weekly Saturday assessment with 10 multiple-choice questions.
        </p>
      </div>

      {message && (
        <div role="status" style={{ ...panelStyle, color: '#69dfad' }}>
          <CheckCircle2 size={18} /> {message}
        </div>
      )}

      {error && (
        <div role="alert" style={{ ...panelStyle, color: '#ff9999' }}>
          {error}
        </div>
      )}

      {selectedExam ? (
        <div style={panelStyle}>
          <button
            type="button"
            onClick={closeExam}
            className="back-link"
          >
            ← Back to practical exams
          </button>

          <h2>{selectedExam.title}</h2>
          <p>{selectedExam.description}</p>
          <p>
            <CalendarDays size={15} />{' '}
            {new Date(`${selectedExam.exam_date}T12:00:00`).toLocaleDateString('en-IN')}
          </p>

          {myAttempt && !isOwner ? (
            <div style={{ ...panelStyle, textAlign: 'center' }}>
              <Award size={34} color="#42d5ed" />
              <h2>Your result</h2>
              <div style={{ fontSize: '34px', fontWeight: 800 }}>
                {myAttempt.score} / {myAttempt.total}
              </div>
              <p>You have already submitted this practical exam.</p>
            </div>
          ) : (
            <>
              {questions.map((question, index) => (
                <div key={question.id} style={panelStyle}>
                  <h3>
                    Q{index + 1}. {question.question_text}
                  </h3>

                  {question.options.map((option, optionIndex) => (
                    <label
                      key={optionIndex}
                      style={{
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                        padding: '12px',
                        marginTop: '8px',
                        border: '1px solid #30445d',
                        borderRadius: '8px',
                        cursor: isOwner ? 'default' : 'pointer'
                      }}
                    >
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        checked={answers[question.id] === optionIndex}
                        disabled={isOwner || Boolean(myAttempt)}
                        onChange={() =>
                          setAnswers((current) => ({
                            ...current,
                            [question.id]: optionIndex
                          }))
                        }
                      />
                      {option}
                    </label>
                  ))}
                </div>
              ))}

              {!isOwner && !myAttempt && (
                <button
                  type="button"
                  style={buttonStyle}
                  disabled={saving || questions.length !== 10}
                  onClick={submitExam}
                >
                  {saving ? 'Submitting...' : 'Submit practical exam'}
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {isOwner && (
            <form onSubmit={createExam} style={panelStyle}>
              <div className="eyebrow">OWNER CONTROL</div>
              <h2><Plus size={20} /> Create Saturday Exam</h2>

              <label>
                Exam title
                <input
                  style={fieldStyle}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Example: Electrical Practical Test 01"
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  style={fieldStyle}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Enter exam instructions..."
                  rows={3}
                />
              </label>

              <label>
                Saturday exam date
                <input
                  style={fieldStyle}
                  type="date"
                  value={examDate}
                  onChange={(event) => setExamDate(event.target.value)}
                  required
                />
              </label>

              <h3>Enter 10 questions</h3>

              {draftQuestions.map((question, index) => (
                <div key={index} style={{
                  borderTop: '1px solid #30445d',
                  paddingTop: '18px',
                  marginTop: '18px'
                }}>
                  <h3>Question {index + 1}</h3>

                  <textarea
                    style={fieldStyle}
                    rows={2}
                    value={question.question_text}
                    onChange={(event) =>
                      updateQuestion(index, 'question_text', event.target.value)
                    }
                    placeholder={`Enter question ${index + 1}`}
                    required
                  />

                  {question.options.map((option, optionIndex) => (
                    <div key={optionIndex}>
                      <label>
                        Option {String.fromCharCode(65 + optionIndex)}
                        <input
                          style={fieldStyle}
                          value={option}
                          onChange={(event) =>
                            updateOption(index, optionIndex, event.target.value)
                          }
                          placeholder={`Enter option ${String.fromCharCode(65 + optionIndex)}`}
                          required
                        />
                      </label>
                    </div>
                  ))}

                  <label>
                    Correct answer
                    <select
                      style={fieldStyle}
                      value={question.correct_option}
                      onChange={(event) =>
                        updateQuestion(
                          index,
                          'correct_option',
                          Number(event.target.value)
                        )
                      }
                    >
                      {question.options.map((option, optionIndex) => (
                        <option key={optionIndex} value={optionIndex}>
                          Option {String.fromCharCode(65 + optionIndex)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ))}

              <button type="submit" style={buttonStyle} disabled={saving}>
                <Save size={16} />
                {saving ? 'Publishing...' : 'Publish Saturday Exam'}
              </button>
            </form>
          )}

          <div style={panelStyle}>
            <h2>{isOwner ? 'Published exams' : 'Available practical exams'}</h2>

            {loading ? (
              <p>Loading exams...</p>
            ) : exams.length === 0 ? (
              <p>
                {isOwner
                  ? 'No practical exams have been created yet.'
                  : 'No practical exam has been published yet.'}
              </p>
            ) : (
              exams.map((exam) => (
                <div
                  key={exam.id}
                  style={{
                    padding: '16px 0',
                    borderBottom: '1px solid #30445d'
                  }}
                >
                  <h3>{exam.title}</h3>
                  <p>{exam.description}</p>
                  <p>
                    <CalendarDays size={15} />{' '}
                    {new Date(`${exam.exam_date}T12:00:00`).toLocaleDateString('en-IN')}
                  </p>
                  <button
                    type="button"
                    style={buttonStyle}
                    onClick={() => openExam(exam)}
                  >
                    {isOwner ? 'View exam' : 'Start / View exam'}
                  </button>
                </div>
              ))
            )}
          </div>

          {isOwner && attempts.length > 0 && (
            <div style={panelStyle}>
              <h2>Student practical results</h2>
              {attempts.map((attempt) => (
                <div
                  key={attempt.id}
                  style={{
                    padding: '12px 0',
                    borderBottom: '1px solid #30445d'
                  }}
                >
                  <b>{attempt.username}</b>
                  <p>
                    {exams.find((exam) => exam.id === attempt.exam_id)?.title}
                  </p>
                  <strong>{attempt.score} / {attempt.total}</strong>
                  <small style={{ display: 'block', color: '#9fb0c5' }}>
                    {new Date(attempt.submitted_at).toLocaleString('en-IN')}
                  </small>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
