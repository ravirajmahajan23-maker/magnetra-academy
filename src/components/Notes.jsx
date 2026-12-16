
import { useEffect, useState } from 'react';
import {
  BookOpen,
  Image as ImageIcon,
  Save,
  Eye,
  Edit3,
  ArrowLeft,
  Upload,
  FileText,
  Loader2
} from 'lucide-react';

const BUCKET = 'magnetra-notes';

const MODULES = [
  { id: 'theory', title: 'Transformer Theory' },
  { id: 'parts', title: 'Parts & Construction' },
  { id: 'types', title: 'Types of Transformers' },
  { id: 'special', title: 'Special Purpose Transformers' },
  { id: 'connections', title: 'Transformer Connections' },
  { id: 'calculations', title: 'Transformer Calculations' }
];

export default function Notes({ profile, supabase }) {
  const isOwner = profile?.role === 'owner';
  const watermark = profile?.username || 'MAGNETRA STUDENT';

  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [selectedImages, setSelectedImages] = useState([]);
  const [loadedImages, setLoadedImages] = useState([]);
  const [imagesLoading, setImagesLoading] = useState(false);

  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('theory');
  const [detailedText, setDetailedText] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [filterModule, setFilterModule] = useState('all');

  useEffect(() => {
    loadNotes();
  }, [profile?.id]);

  async function loadNotes() {
    setLoading(true);
    setNotice('');

    try {
      let query = supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false });

      if (!isOwner) {
        query = query.eq('status', 'published');
      }

      const { data, error } = await query;

      if (error) throw error;

      setNotes(data || []);
    } catch (error) {
      showNotice(error.message || 'Unable to load notes.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function showNotice(message, type = 'success') {
    setNotice(message);
    setNoticeType(type);
  }

  function resetForm() {
    setTitle('');
    setModuleId('theory');
    setDetailedText('');
    setSelectedImages([]);
    setEditingId(null);

    const input = document.getElementById('mag-notes-file-input');
    if (input) input.value = '';
  }

  function startEditing(note) {
    setTitle(note.title || '');
    setModuleId(note.module_id || 'theory');
    setDetailedText(note.detailed_text || '');
    setEditingId(note.id);
    setSelectedImages([]);
    setSelectedNote(null);
    setNotice('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveNote(status) {
    if (!title.trim()) {
      showNotice('Please enter a note title.', 'error');
      return;
    }

    if (!moduleId) {
      showNotice('Please select a module.', 'error');
      return;
    }

    setSaving(true);
    setNotice('');

    let noteId = editingId;

    try {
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
          .select('id')
          .single();

        if (error) throw error;

        noteId = data.id;
      }

      if (selectedImages.length > 0) {
        const imageRecords = [];

        for (let index = 0; index < selectedImages.length; index++) {
          const file = selectedImages[index];
          const safeName = file.name.replace(/[^\w.-]/g, '_');
          const storagePath =
            `${noteId}/${crypto.randomUUID()}-${safeName}`;

          const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(storagePath, file, {
              cacheControl: '3600',
              upsert: false,
              contentType: file.type || 'application/octet-stream'
            });

          if (uploadError) throw uploadError;

          imageRecords.push({
            note_id: noteId,
            storage_path: storagePath,
            sort_order: index
          });
        }

        const { error: imageError } = await supabase
          .from('note_images')
          .insert(imageRecords);

        if (imageError) throw imageError;
      }

      showNotice(
        status === 'published'
          ? 'Note published successfully.'
          : 'Note saved as draft.',
        'success'
      );

      resetForm();
      await loadNotes();
    } catch (error) {
      showNotice(
        error.message || 'Unable to save note. Please try again.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  async function openNote(note) {
    setSelectedNote(note);
    setLoadedImages([]);
    setImagesLoading(true);
    setNotice('');

    try {
      const { data, error } = await supabase
        .from('note_images')
        .select('id, storage_path, sort_order')
        .eq('note_id', note.id)
        .order('sort_order', { ascending: true });

      if (error) throw error;

      const imageResults = await Promise.all(
        (data || []).map(async (item) => {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from(BUCKET)
              .createSignedUrl(item.storage_path, 3600);

          if (signedError) {
            return null;
          }

          return {
            id: item.id,
            url: signedData.signedUrl
          };
        })
      );

      setLoadedImages(imageResults.filter(Boolean));
    } catch (error) {
      showNotice(
        error.message || 'Unable to load note images.',
        'error'
      );
    } finally {
      setImagesLoading(false);
    }
  }

  function getModuleTitle(id) {
    return MODULES.find((module) => module.id === id)?.title || id;
  }

  const filteredNotes = notes.filter((note) => {
    return filterModule === 'all' || note.module_id === filterModule;
  });

  function protectionHandlers(event) {
    event.preventDefault();
  }

  return (
    <div className="mag-notes-page">
      <div className="mag-notes-header">
        <div className="eyebrow">
          <BookOpen size={14} />
          MAGNETRA KNOWLEDGE LIBRARY
        </div>

        <h1>Study Notes</h1>
        <p>
          {isOwner
            ? 'Create, organize and publish study notes for your students.'
            : 'Access your published transformer engineering study notes.'}
        </p>
      </div>

      {notice && (
        <div className={`mag-notes-status ${noticeType}`}>
          {notice}
        </div>
      )}

      {isOwner && !selectedNote && (
        <section className="mag-notes-panel">
          <h2>
            {editingId ? 'Edit Study Note' : 'Create New Study Note'}
          </h2>

          <form
            className="mag-notes-form"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="mag-notes-field">
              <label htmlFor="mag-notes-title">1. Note Title</label>
              <input
                id="mag-notes-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter the title of this note"
                maxLength={180}
              />
            </div>

            <div className="mag-notes-field">
              <label htmlFor="mag-notes-module">Select Module</label>
              <select
                id="mag-notes-module"
                value={moduleId}
                onChange={(event) => setModuleId(event.target.value)}
              >
                {MODULES.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="mag-notes-field">
              <label htmlFor="mag-notes-file-input">
                2. Upload Images
              </label>

              <input
                id="mag-notes-file-input"
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => {
                  setSelectedImages(
                    Array.from(event.target.files || [])
                  );
                }}
              />

              <span className="mag-notes-hint">
                Select multiple images together. You can add any number
                of images, subject to your available storage space.
              </span>

              {selectedImages.length > 0 && (
                <span className="mag-notes-hint">
                  {selectedImages.length} image(s) selected.
                </span>
              )}
            </div>

            <div className="mag-notes-field">
              <label htmlFor="mag-notes-detailed-text">
                3. Detailed Text
              </label>

              <textarea
                id="mag-notes-detailed-text"
                value={detailedText}
                onChange={(event) => setDetailedText(event.target.value)}
                placeholder="Write the detailed explanation for this topic..."
              />
            </div>

            <div className="mag-notes-actions">
              <button
                type="button"
                className="primary-button"
                disabled={saving}
                onClick={() => saveNote('draft')}
              >
                {saving ? (
                  <Loader2 size={15} className="spinner" />
                ) : (
                  <Save size={15} />
                )}
                Save Draft
              </button>

              <button
                type="button"
                className="primary-button"
                disabled={saving}
                onClick={() => saveNote('published')}
              >
                <Upload size={15} />
                Publish Note
              </button>

              {editingId && (
                <button
                  type="button"
                  className="outline-button"
                  disabled={saving}
                  onClick={resetForm}
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {selectedNote ? (
        <section className="mag-notes-viewer">
          <button
            type="button"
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
            {getModuleTitle(selectedNote.module_id)}
          </div>

          <h2>{selectedNote.title}</h2>

          <div
            onContextMenu={protectionHandlers}
            onCopy={protectionHandlers}
            onCut={protectionHandlers}
            onDragStart={protectionHandlers}
          >
            {imagesLoading ? (
              <div className="mag-notes-empty">
                Loading note images...
              </div>
            ) : loadedImages.length > 0 ? (
              <div className="mag-notes-images">
                {loadedImages.map((image) => (
                  <div
                    className="mag-notes-image-wrap"
                    key={image.id}
                  >
                    <img
                      src={image.url}
                      alt="Study note illustration"
                      loading="lazy"
                      draggable="false"
                    />

                    <div className="mag-notes-watermark">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <span key={index}>{watermark}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mag-notes-empty">
                No images have been added to this note.
              </div>
            )}

            <div className="mag-notes-text">
              {selectedNote.detailed_text || 'No detailed text available.'}

              <div className="mag-notes-watermark">
                {Array.from({ length: 6 }).map((_, index) => (
                  <span key={index}>{watermark}</span>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className="mag-notes-panel">
            <div className="mag-notes-field">
              <label htmlFor="mag-notes-filter">Filter by Module</label>
              <select
                id="mag-notes-filter"
                value={filterModule}
                onChange={(event) => setFilterModule(event.target.value)}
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

          {loading ? (
            <div className="mag-notes-empty">
              Loading notes...
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="mag-notes-empty">
              <FileText size={25} />
              <p>No notes available in this section yet.</p>
            </div>
          ) : (
            <div className="mag-notes-list">
              {filteredNotes.map((note) => (
                <article className="mag-notes-card" key={note.id}>
                  <div className="module-tag">
                    {getModuleTitle(note.module_id)}
                  </div>

                  <h3>{note.title}</h3>

                  <p>
                    {note.detailed_text
                      ? `${note.detailed_text.slice(0, 130)}${note.detailed_text.length > 130 ? '...' : ''}`
                      : 'Open this note to view its images and content.'}
                  </p>

                  <div className="mag-notes-card-meta">
                    <span>
                      {note.status === 'published' ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                    <span>
                      {note.created_at
                        ? new Date(note.created_at).toLocaleDateString()
                        : ''}
                    </span>
                  </div>

                  <div className="mag-notes-actions" style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => openNote(note)}
                    >
                      <Eye size={14} />
                      View Note
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        className="outline-button"
                        onClick={() => startEditing(note)}
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
