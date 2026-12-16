
import { useEffect, useState } from 'react';
import {
  BookOpen, Image as ImageIcon, Upload, Save, Eye,
  Edit3, ArrowLeft, Loader2, FileText, CheckCircle2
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
  const watermark = 'MAGNETRA ENGINEERING ACADEMY WORKSPACE';

  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [selectedImages, setSelectedImages] = useState([]);
  const [loadedImages, setLoadedImages] = useState([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('theory');
  const [detailedText, setDetailedText] = useState('');

  useEffect(() => {
    loadNotes();
  }, []);

  async function loadNotes() {
    setLoading(true);
    setNotice('');

    const { data, error } = await supabase
      .from('notes')
      .select('*')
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
    setDetailedText('');
    setSelectedImages([]);
    setEditingId(null);
  }

  function startNewNote() {
    resetForm();
    setSelectedNote(null);
    setNotice('');
  }

  async function openNote(note) {
    setSelectedNote(note);
    setLoadedImages([]);
    setImagesLoading(true);
    setNotice('');

    const { data, error } = await supabase
      .from('note_images')
      .select('*')
      .eq('note_id', note.id)
      .order('sort_order', { ascending: true });

    if (error) {
      setNotice(error.message);
      setImagesLoading(false);
      return;
    }

    const imageResults = await Promise.all(
      (data || []).map(async (item) => {
        const { data: signed, error: signedError } =
          await supabase.storage
            .from(BUCKET)
            .createSignedUrl(item.storage_path, 3600);

        if (signedError) return null;

        return {
          id: item.id,
          url: signed.signedUrl
        };
      })
    );

    setLoadedImages(imageResults.filter(Boolean));
    setImagesLoading(false);
  }

  async function uploadImages(noteId) {
    if (!selectedImages.length) return;

    const uploadedRecords = [];

    for (let i = 0; i < selectedImages.length; i++) {
      const file = selectedImages[i];

      if (!file.type.startsWith('image/')) {
        throw new Error(`${file.name} is not an image.`);
      }

      const safeName = file.name
        .replace(/[^a-zA-Z0-9._-]/g, '_');

      const uniqueName =
        `${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;

      const storagePath = `${noteId}/${uniqueName}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      uploadedRecords.push({
        note_id: noteId,
        storage_path: storagePath,
        sort_order: i
      });
    }

    if (uploadedRecords.length) {
      const { error } = await supabase
        .from('note_images')
        .insert(uploadedRecords);

      if (error) throw error;
    }
  }

  async function saveNote(status) {
    if (!title.trim()) {
      setNotice('Please enter a note title.');
      return;
    }

    if (!moduleId) {
      setNotice('Please select a module.');
      return;
    }

    if (!detailedText.trim()) {
      setNotice('Please enter the detailed note text.');
      return;
    }

    setSaving(true);
    setNotice('');

    try {
      let noteId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from('notes')
          .update({
            title: title.trim(),
            module_id: moduleId,
            detailed_text: detailedText,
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
            detailed_text: detailedText,
            status,
            created_by: profile.id
          })
          .select()
          .single();

        if (error) throw error;
        noteId = data.id;
      }

      await uploadImages(noteId);

      setNotice(
        status === 'published'
          ? 'Note published successfully.'
          : 'Note saved as draft.'
      );

      resetForm();
      setSelectedNote(null);
      await loadNotes();
    } catch (error) {
      setNotice(`Could not save note: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  function editNote(note) {
    setEditingId(note.id);
    setTitle(note.title);
    setModuleId(note.module_id);
    setDetailedText(note.detailed_text || '');
    setSelectedImages([]);
    setSelectedNote(null);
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

    setNotice(status === 'published'
      ? 'Note published.'
      : 'Note moved to drafts.'
    );

    setSelectedNote(null);
    await loadNotes();
  }

  const visibleNotes = notes.filter((note) => {
    const matchesModule =
      filter === 'all' || note.module_id === filter;

    return matchesModule;
  });

  function Watermark() {
    return (
      <div className="mag-notes-watermark" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <span key={index}>{watermark}</span>
        ))}
      </div>
    );
  }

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
            ? 'Create, organize and publish study notes for your students.'
            : 'Access your published transformer study materials.'}
        </p>
      </div>

      {notice && (
        <div className="mag-notes-status success">
          {notice}
        </div>
      )}

      {isOwner && !selectedNote && (
        <div className="mag-notes-panel">
          <h2>
            {editingId ? 'Edit Study Note' : 'Create New Note'}
          </h2>

          <div className="mag-notes-form">
            <div className="mag-notes-field">
              <label>01 — Note Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter note title..."
              />
            </div>

            <div className="mag-notes-field">
              <label>Module</label>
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
              <label>02 — Upload Images</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setSelectedImages(Array.from(e.target.files || []))
                }
              />

              <span className="mag-notes-hint">
                Select multiple images together. You can add more images
                when editing an existing note. Upload images only.
              </span>

              {selectedImages.length > 0 && (
                <span className="mag-notes-hint">
                  {selectedImages.length} image(s) selected.
                </span>
              )}
            </div>

            <div className="mag-notes-field">
              <label>03 — Detailed Text</label>
              <textarea
                value={detailedText}
                onChange={(e) => setDetailedText(e.target.value)}
                placeholder="Write the complete study notes here..."
              />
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
                Publish Note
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
              setLoadedImages([]);
            }}
          >
            <ArrowLeft size={15} />
            Back to Notes
          </button>

          <div className="module-tag">
            {MODULES.find((m) => m.id === selectedNote.module_id)?.title}
          </div>

          <h2>{selectedNote.title}</h2>

          {isOwner && (
            <div className="mag-notes-actions">
              <button
                className="outline-button"
                onClick={() => editNote(selectedNote)}
              >
                <Edit3 size={14} /> Edit Note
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
            </div>
          )}

          {imagesLoading ? (
            <div className="mag-notes-empty">
              <Loader2 size={18} className="spinner" />
              Loading images...
            </div>
          ) : (
            loadedImages.length > 0 && (
              <div className="mag-notes-images">
                {loadedImages.map((image) => (
                  <div
                    className="mag-notes-image-wrap"
                    key={image.id}
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                  >
                    <img
                      src={image.url}
                      alt="Study note illustration"
                      loading="lazy"
                      draggable="false"
                    />
                    <Watermark />
                  </div>
                ))}
              </div>
            )
          )}

          <div
            className="mag-notes-text"
            onContextMenu={(e) => e.preventDefault()}
            onCopy={(e) => e.preventDefault()}
            onCut={(e) => e.preventDefault()}
          >
            <Watermark />
            {selectedNote.detailed_text}
          </div>
        </div>
      ) : (
        <>
          <div className="mag-notes-panel">
            <div className="mag-notes-field">
              <label>Filter Notes by Module</label>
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
                Loading notes...
              </div>
            ) : visibleNotes.length === 0 ? (
              <div className="mag-notes-empty">
                <FileText size={22} />
                <p>No notes available in this module yet.</p>
              </div>
            ) : (
              visibleNotes.map((note) => (
                <div className="mag-notes-card" key={note.id}>
                  <div className="module-tag">
                    {MODULES.find((m) => m.id === note.module_id)?.title}
                  </div>

                  <h3>{note.title}</h3>

                  <p>
                    {(note.detailed_text || '').slice(0, 130)}
                    {note.detailed_text?.length > 130 ? '...' : ''}
                  </p>

                  {isOwner && (
                    <div className="mag-notes-card-meta">
                      <span>
                        {note.status === 'published'
                          ? 'PUBLISHED'
                          : 'DRAFT'}
                      </span>
                    </div>
                  )}

                  <div className="mag-notes-actions">
                    <button
                      className="primary-button"
                      onClick={() => openNote(note)}
                    >
                      <Eye size={14} /> Open Note
                    </button>

                    {isOwner && (
                      <button
                        className="outline-button"
                        onClick={() => editNote(note)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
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
