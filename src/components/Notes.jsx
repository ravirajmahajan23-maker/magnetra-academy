
import { useEffect, useState } from 'react';
import {
  BookOpen,
  Upload,
  Save,
  Eye,
  Edit3,
  Trash2,
  ArrowLeft,
  Loader2,
  FileText,
  FileUp
} from 'lucide-react';

const MODULES = [
  { id: 'theory', title: 'Transformer Theory' },
  { id: 'parts', title: 'Parts & Construction' },
  { id: 'types', title: 'Types of Transformers' },
  { id: 'special', title: 'Special Purpose Transformers' },
  { id: 'connections', title: 'Transformer Connections' },
  { id: 'calculations', title: 'Transformer Calculations' }
];

const BUCKET = 'magnetra-notes';

export default function Notes({ profile, supabase }) {
  const isOwner = profile?.role === 'owner';

  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('theory');
  const [selectedPdf, setSelectedPdf] = useState(null);

  useEffect(() => {
    loadNotes();
  }, []);

  async function loadNotes() {
    setLoading(true);

    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .not('pdf_storage_path', 'is', null)
      .order('created_at', { ascending: false });

    if (error) {
      setNotice(error.message);
    } else {
      setNotes(data || []);
    }

    setLoading(false);
  }

  function resetForm() {
    setTitle('');
    setModuleId('theory');
    setSelectedPdf(null);
    setEditingId(null);
  }

  function startNewNote() {
    resetForm();
    setSelectedNote(null);
    setPdfUrl('');
    setNotice('');
  }

  async function openNote(note) {
    setSelectedNote(note);
    setPdfUrl('');
    setNotice('');

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(note.pdf_storage_path, 3600);

    if (error) {
      setNotice(`Could not open PDF: ${error.message}`);
      return;
    }

    setPdfUrl(data.signedUrl);
  }

  async function saveNote(status) {
    if (!title.trim()) {
      setNotice('Please enter the PDF note title.');
      return;
    }

    if (!moduleId) {
      setNotice('Please select a course module.');
      return;
    }

    if (!editingId && !selectedPdf) {
      setNotice('Please select a PDF file.');
      return;
    }

    if (selectedPdf) {
      const isPdf =
        selectedPdf.type === 'application/pdf' ||
        selectedPdf.name.toLowerCase().endsWith('.pdf');

      if (!isPdf) {
        setNotice('Only PDF files are allowed.');
        return;
      }
    }

    setSaving(true);
    setNotice('');

    try {
      let noteId = editingId;
      let oldPath = null;

      if (editingId) {
        const existing = notes.find((n) => n.id === editingId);
        oldPath = existing?.pdf_storage_path || null;

        const { error } = await supabase
          .from('notes')
          .update({
            title: title.trim(),
            module_id: moduleId,
            status,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('notes')
          .insert({
            title: title.trim(),
            module_id: moduleId,
            detailed_text: '',
            status,
            created_by: profile.id
          })
          .select()
          .single();

        if (error) throw error;
        noteId = data.id;
      }

      if (selectedPdf) {
        const safeName = selectedPdf.name.replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        );

        const storagePath =
          `pdf/${noteId}/${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(storagePath, selectedPdf, {
            cacheControl: '3600',
            contentType: 'application/pdf',
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { error: updateError } = await supabase
          .from('notes')
          .update({
            pdf_storage_path: storagePath,
            pdf_file_name: selectedPdf.name,
            updated_at: new Date().toISOString()
          })
          .eq('id', noteId);

        if (updateError) throw updateError;

        if (oldPath) {
          await supabase.storage
            .from(BUCKET)
            .remove([oldPath]);
        }
      }

      setNotice(
        status === 'published'
          ? 'PDF note published successfully.'
          : 'PDF note saved as draft.'
      );

      resetForm();
      setSelectedNote(null);
      await loadNotes();
    } catch (error) {
      setNotice(`Could not save PDF note: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  function editNote(note) {
    setEditingId(note.id);
    setTitle(note.title);
    setModuleId(note.module_id);
    setSelectedPdf(null);
    setSelectedNote(null);
    setPdfUrl('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function changeStatus(note, status) {
    setNotice('');

    const { error } = await supabase
      .from('notes')
      .update({
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', note.id);

    if (error) {
      setNotice(error.message);
      return;
    }

    setSelectedNote(null);
    setPdfUrl('');
    setNotice(
      status === 'published'
        ? 'PDF note published.'
        : 'PDF note moved to drafts.'
    );

    await loadNotes();
  }

  async function deleteNote(note) {
    const confirmed = window.confirm(
      `Delete "${note.title}" permanently?`
    );

    if (!confirmed) return;

    setSaving(true);
    setNotice('');

    try {
      if (note.pdf_storage_path) {
        const { error: storageError } = await supabase.storage
          .from(BUCKET)
          .remove([note.pdf_storage_path]);

        if (storageError) throw storageError;
      }

      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', note.id);

      if (error) throw error;

      setSelectedNote(null);
      setPdfUrl('');
      setNotice('PDF note deleted successfully.');
      await loadNotes();
    } catch (error) {
      setNotice(`Could not delete note: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  const visibleNotes = notes.filter((note) =>
    filter === 'all' || note.module_id === filter
  );

  return (
    <div className="mag-notes-page">

      <div className="mag-notes-header">
        <div className="eyebrow">
          <BookOpen size={14} />
          MAGNETRA LEARNING RESOURCES
        </div>

        <h1>Study <span>Notes</span></h1>

        <p>
          {isOwner
            ? 'Manage and publish PDF study materials.'
            : 'Access your published PDF study materials.'}
        </p>
      </div>

      {notice && (
        <div className="mag-notes-status">
          {notice}
        </div>
      )}

      {isOwner && !selectedNote && (
        <div className="mag-notes-panel">

          <h2>
            {editingId ? 'Edit PDF Note' : 'Upload New PDF Note'}
          </h2>

          <div className="mag-notes-form">

            <div className="mag-notes-field">
              <label>01 — PDF Note Title</label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter PDF note title..."
              />
            </div>

            <div className="mag-notes-field">
              <label>Course Module</label>

              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
              >
                {MODULES.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="mag-notes-field">
              <label>02 — Upload PDF File</label>

              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) =>
                  setSelectedPdf(e.target.files?.[0] || null)
                }
              />

              <span className="mag-notes-hint">
                Select one PDF file. When editing, upload a new
                PDF only if you want to replace the existing file.
              </span>

              {selectedPdf && (
                <span className="mag-notes-hint">
                  Selected: {selectedPdf.name}
                </span>
              )}
            </div>

            <div className="mag-notes-actions">

              <button
                className="primary-button"
                disabled={saving}
                onClick={() => saveNote('draft')}
              >
                {saving
                  ? <Loader2 size={15} className="spinner" />
                  : <Save size={15} />}
                Save Draft
              </button>

              <button
                className="primary-button"
                disabled={saving}
                onClick={() => saveNote('published')}
              >
                {saving
                  ? <Loader2 size={15} className="spinner" />
                  : <Upload size={15} />}
                Publish PDF
              </button>

              {editingId && (
                <button
                  className="outline-button"
                  onClick={resetForm}
                >
                  Cancel Editing
                </button>
              )}

            </div>
          </div>
        </div>
      )}

      {selectedNote ? (
        <div className="mag-notes-viewer">

          <button
            className="back-link"
            onClick={() => {
              setSelectedNote(null);
              setPdfUrl('');
            }}
          >
            <ArrowLeft size={15} />
            Back to Notes
          </button>

          <div className="module-tag">
            {MODULES.find(
              (m) => m.id === selectedNote.module_id
            )?.title}
          </div>

          <h2>{selectedNote.title}</h2>

          {isOwner && (
            <div className="mag-notes-actions">

              <button
                className="outline-button"
                onClick={() => editNote(selectedNote)}
              >
                <Edit3 size={14} />
                Edit / Replace PDF
              </button>

              <button
                className="outline-button"
                onClick={() => changeStatus(
                  selectedNote,
                  selectedNote.status === 'published'
                    ? 'draft'
                    : 'published'
                )}
              >
                {selectedNote.status === 'published'
                  ? 'Unpublish'
                  : 'Publish'}
              </button>

              <button
                className="outline-button"
                disabled={saving}
                onClick={() => deleteNote(selectedNote)}
              >
                <Trash2 size={14} />
                Delete PDF
              </button>

            </div>
          )}

          {pdfUrl ? (
            <div className="mag-pdf-container">

              <div className="mag-pdf-watermark" aria-hidden="true">
                MAGNETRA ENGINEERING ACADEMY WORKSPACE
              </div>

              <iframe
                className="mag-pdf-frame"
                src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                title={selectedNote.title}
                onContextMenu={(e) => e.preventDefault()}
              />

            </div>
          ) : (
            <div className="mag-notes-empty">
              <Loader2 size={20} className="spinner" />
              Preparing PDF viewer...
            </div>
          )}

        </div>
      ) : (
        <>
          <div className="mag-notes-panel">
            <div className="mag-notes-field">
              <label>Filter PDF Notes by Module</label>

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All Modules</option>

                {MODULES.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mag-notes-list">

            {loading ? (
              <div className="mag-notes-empty">
                Loading PDF notes...
              </div>
            ) : visibleNotes.length === 0 ? (
              <div className="mag-notes-empty">
                <FileText size={22} />
                <p>No PDF notes available in this module yet.</p>
              </div>
            ) : (
              visibleNotes.map((note) => (
                <div className="mag-notes-card" key={note.id}>

                  <div className="module-tag">
                    {MODULES.find(
                      (m) => m.id === note.module_id
                    )?.title}
                  </div>

                  <div className="mag-pdf-card-title">
                    <FileText size={22} />
                    <h3>{note.title}</h3>
                  </div>

                  {isOwner && (
                    <div className="mag-notes-card-meta">
                      {note.status === 'published'
                        ? 'PUBLISHED'
                        : 'DRAFT'}
                    </div>
                  )}

                  <div className="mag-notes-actions">

                    <button
                      className="primary-button"
                      onClick={() => openNote(note)}
                    >
                      <Eye size={14} />
                      View PDF
                    </button>

                    {isOwner && (
                      <>
                        <button
                          className="outline-button"
                          onClick={() => editNote(note)}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>

                        <button
                          className="outline-button"
                          disabled={saving}
                          onClick={() => deleteNote(note)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </>
                    )}

                  </div>
                </div>
              ))
            )}

          </div>
        </>
      )}

    </div>
  );
}
