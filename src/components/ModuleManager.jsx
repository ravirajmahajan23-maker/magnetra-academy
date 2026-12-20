import { useEffect, useState } from 'react';
import {
  Plus, Trash2, Save, Edit3, ChevronDown, ChevronUp,
  ImagePlus, Eye, EyeOff, X, ArrowUp, ArrowDown, Upload, Loader2
} from 'lucide-react';
import {
  saveLearningModule,
  deleteLearningModule
} from '../lib/learningModules.js';
import { supabase } from '../lib/supabase.js';

const IMAGE_BUCKET = 'magnetra-topic-images';
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif'
]);

const defaultSections = [
  { id: 'definition', title: 'Definition', type: 'text', content: '' },
  { id: 'purpose', title: 'Purpose', type: 'text', content: '' },
  { id: 'construction', title: 'Construction', type: 'text', content: '' },
  { id: 'working', title: 'Working Principle', type: 'list', content: [] },
  { id: 'formula', title: 'Formula', type: 'text', content: '' },
  { id: 'applications', title: 'Applications', type: 'list', content: [] },
  { id: 'advantages', title: 'Advantages', type: 'list', content: [] },
  { id: 'disadvantages', title: 'Disadvantages', type: 'list', content: [] }
];

const emptyTopic = () => ({
  id: `topic-${Date.now()}`,
  title: '',
  definition: '',
  purpose: '',
  construction: '',
  working: [],
  formula: '',
  applications: [],
  advantages: [],
  disadvantages: [],
  points: 0,
  images: [],
  sections: defaultSections.map((section) => ({
    ...section,
    content: Array.isArray(section.content) ? [] : ''
  }))
});

const emptyModule = () => ({
  id: `module-${Date.now()}`,
  number: '',
  title: '',
  short: '',
  icon: 'BookOpen',
  color: 'blue',
  description: '',
  topics: [],
  is_published: false,
  sort_order: 999
});

function makeSections(topic) {
  if (Array.isArray(topic.sections) && topic.sections.length) {
    return topic.sections;
  }

  return defaultSections.map((section) => {
    const value = topic[section.id];
    return {
      ...section,
      content: value ?? (section.type === 'list' ? [] : '')
    };
  });
}

function syncSections(topic) {
  const updated = { ...topic };

  (topic.sections || []).forEach((section) => {
    if (section.id && section.id !== 'custom') {
      updated[section.id] = section.content;
    }
  });

  return updated;
}

function safeStoragePart(value) {
  const cleaned = String(value || 'item')
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);

  return cleaned || 'item';
}

function getUniqueUploadId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getFileExtension(file) {
  const fromName = file.name?.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
  if (fromName) return fromName;

  const mimeExtensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
  };

  return mimeExtensions[file.type] || 'img';
}

// The module editor draft is stored locally so it survives page changes and refreshes.
const MODULE_DRAFT_KEY = 'magnetra_module_manager_draft_v1';

function getSavedModuleDraft() {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(MODULE_DRAFT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const savedModule =
      parsed?.editing && typeof parsed.editing === 'object'
        ? parsed.editing
        : parsed?.module && typeof parsed.module === 'object'
          ? parsed.module
          : Array.isArray(parsed?.topics)
            ? parsed
            : null;

    if (!savedModule || !Array.isArray(savedModule.topics)) return null;

    return {
      editing: {
        ...savedModule,
        topics: savedModule.topics
          .filter((topic) => topic && typeof topic === 'object')
          .map((topic) => ({
            ...topic,
            images: Array.isArray(topic.images)
              ? topic.images.filter((image) => image && typeof image === 'object')
              : [],
            sections: Array.isArray(topic.sections) ? topic.sections : makeSections(topic)
          }))
      },
      expandedTopic: Number.isInteger(parsed?.expandedTopic)
        ? parsed.expandedTopic
        : 0
    };
  } catch (error) {
    console.warn('Could not restore the saved Module Manager draft:', error);
    return null;
  }
}

export default function ModuleManager({ modules = [], onRefresh }) {
  const [initialDraft] = useState(() => getSavedModuleDraft());
  const [editing, setEditing] = useState(() => initialDraft?.editing ?? null);
  const [expandedTopic, setExpandedTopic] = useState(() => initialDraft?.expandedTopic ?? 0);
  const [busy, setBusy] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [notice, setNotice] = useState('');
  const [draftStatus, setDraftStatus] = useState(() =>
    initialDraft ? 'Restored an unfinished module draft from this browser.' : ''
  );

  // Persist every editor change immediately after React applies the state update.
  // This includes text fields, section content, topic order, and uploaded image URLs.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!editing) {
      try {
        window.localStorage.removeItem(MODULE_DRAFT_KEY);
        setDraftStatus('');
      } catch (error) {
        setDraftStatus(`Could not clear the saved draft: ${error?.message || 'Browser storage is unavailable.'}`);
      }
      return;
    }

    try {
      const draft = JSON.stringify({
        version: 1,
        editing,
        expandedTopic,
        savedAt: new Date().toISOString()
      });

      window.localStorage.setItem(MODULE_DRAFT_KEY, draft);

      // Verify the browser accepted the write instead of silently losing the draft.
      if (window.localStorage.getItem(MODULE_DRAFT_KEY) !== draft) {
        throw new Error('The browser did not confirm the saved draft.');
      }

      setDraftStatus('Draft automatically saved in this browser.');
    } catch (error) {
      setDraftStatus(`Draft auto-save failed: ${error?.message || 'Browser storage is unavailable.'}`);
    }
  }, [editing, expandedTopic]);

  const closeEditor = () => {
    try {
      window.localStorage.removeItem(MODULE_DRAFT_KEY);
    } catch (error) {
      console.warn('Could not remove the saved Module Manager draft:', error);
    }

    setEditing(null);
    setExpandedTopic(0);
    setDraftStatus('');
  };

  const updateModule = (key, value) => {
    setEditing((current) => ({ ...current, [key]: value }));
  };

  const updateTopic = (index, key, value) => {
    setEditing((current) => ({
      ...current,
      topics: current.topics.map((topic, i) =>
        i === index ? { ...topic, [key]: value } : topic
      )
    }));
  };

  const updateSection = (topicIndex, sectionIndex, key, value) => {
    const topic = editing.topics[topicIndex];
    const sections = [...(topic.sections || makeSections(topic))];
    sections[sectionIndex] = {
      ...sections[sectionIndex],
      [key]: value
    };
    updateTopic(topicIndex, 'sections', sections);
  };

  const addSection = (index) => {
    const topic = editing.topics[index];
    const sections = [...(topic.sections || makeSections(topic))];
    sections.push({
      id: `custom-${Date.now()}`,
      title: 'New Section',
      type: 'text',
      content: ''
    });

    updateTopic(index, 'sections', sections);
  };

  const removeSection = (topicIndex, sectionIndex) => {
    if (!window.confirm('Delete this section?')) return;

    const topic = editing.topics[topicIndex];
    const sections = [...(topic.sections || makeSections(topic))];
    sections.splice(sectionIndex, 1);
    updateTopic(topicIndex, 'sections', sections);
  };

  const moveSection = (topicIndex, sectionIndex, direction) => {
    const topic = editing.topics[topicIndex];
    const sections = [...(topic.sections || makeSections(topic))];
    const target = sectionIndex + direction;

    if (target < 0 || target >= sections.length) return;

    [sections[sectionIndex], sections[target]] =
      [sections[target], sections[sectionIndex]];

    updateTopic(topicIndex, 'sections', sections);
  };

  const updateList = (index, key, value) => {
    updateTopic(
      index,
      key,
      value.split('\n').map((item) => item.trim()).filter(Boolean)
    );
  };

  const addTopic = () => {
    setEditing((current) => ({
      ...current,
      topics: [...current.topics, emptyTopic()]
    }));
    setExpandedTopic(editing.topics.length);
  };

  const removeTopic = (index) => {
    if (!window.confirm('Delete this topic?')) return;
    setEditing((current) => ({
      ...current,
      topics: current.topics.filter((_, i) => i !== index)
    }));
    setExpandedTopic((current) => {
      if (current === index) return -1;
      if (current > index) return current - 1;
      return current;
    });
  };

  const addImage = (index) => {
    const topic = editing.topics[index];
    updateTopic(index, 'images', [
      ...(Array.isArray(topic.images) ? topic.images : []),
      { src: '', caption: '', title: '' }
    ]);
  };

  const updateImage = (topicIndex, imageIndex, key, value) => {
    const images = [...(editing.topics[topicIndex].images || [])];
    images[imageIndex] = { ...images[imageIndex], [key]: value };
    updateTopic(topicIndex, 'images', images);
  };

  const removeImage = (topicIndex, imageIndex) => {
    const images = [...(editing.topics[topicIndex].images || [])];
    images.splice(imageIndex, 1);
    updateTopic(topicIndex, 'images', images);
  };

  const uploadTopicImage = async (topicIndex, imageIndex, file) => {
    if (!file) return;

    if (uploadingImage || busy) {
      setNotice('Please wait for the current operation to finish.');
      return;
    }

    if (!supabase) {
      setNotice('Image upload is unavailable because Supabase is not configured.');
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setNotice('Choose a PNG, JPG, WEBP or GIF image.');
      return;
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
      setNotice('The image must be smaller than 10 MB.');
      return;
    }

    const topic = editing?.topics?.[topicIndex];
    if (!topic || !topic.images?.[imageIndex]) {
      setNotice('This image field is no longer available. Please try again.');
      return;
    }

    const modulePart = safeStoragePart(editing.id || editing.title);
    const topicPart = safeStoragePart(topic.id || topic.title);
    const filePart = safeStoragePart(file.name.replace(/\.[^.]+$/, ''));
    const extension = getFileExtension(file);
    const storagePath = `topics/${modulePart}/${topicPart}/${getUniqueUploadId()}-${filePart}.${extension}`;

    setUploadingImage(true);
    setNotice('Uploading image...');

    try {
      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(storagePath);

      const publicUrl = publicUrlData?.publicUrl;
      if (!publicUrl) {
        throw new Error('The image uploaded, but its public URL could not be created.');
      }

      updateImage(topicIndex, imageIndex, 'src', publicUrl);
      setNotice('Image uploaded. Click Save Module to save the image in this lesson.');
    } catch (error) {
      setNotice(error?.message || 'Image upload failed. Please try again.');
    } finally {
      setUploadingImage(false);
    }
  };

  const save = async () => {
    if (!editing.title.trim()) {
      setNotice('Enter a module title.');
      return;
    }

    if (uploadingImage) {
      setNotice('Wait until the image upload finishes before saving the module.');
      return;
    }

    setBusy(true);
    setNotice('');

    try {
      const payload = {
        ...editing,
        topics: editing.topics.map(syncSections)
      };
      await saveLearningModule(payload);
      closeEditor();
      setNotice('Module saved successfully.');
      await onRefresh?.();
    } catch (error) {
      setNotice(error?.message || 'Could not save module.');
    } finally {
      setBusy(false);
    }
  };

  const removeModule = async (module) => {
    if (!window.confirm(`Delete "${module.title}" and all its topics?`)) return;

    setBusy(true);
    setNotice('');
    try {
      await deleteLearningModule(module.id);
      setNotice('Module deleted.');
      await onRefresh?.();
    } catch (error) {
      setNotice(error?.message || 'Could not delete module.');
    } finally {
      setBusy(false);
    }
  };

  const editModule = (module) => {
    setEditing({
      ...module,
      topics: (Array.isArray(module.topics) ? module.topics : []).map((topic) => ({
        ...topic,
        images: Array.isArray(topic.images)
          ? topic.images.filter((image) => image && typeof image === 'object')
          : [],
        sections: makeSections(topic)
      }))
    });
    setExpandedTopic(0);
    setNotice('');
  };

  if (editing) {
    return (
      <section className="module-manager">
        <div className="module-manager-heading">
          <div>
            <span className="eyebrow">OWNER CONTROL</span>
            <h2>
              {modules.some((module) => module.id === editing.id)
                ? 'Edit Module'
                : 'Create Module'}
            </h2>
          </div>
          <button
            type="button"
            className="secondary-btn"
            disabled={busy || uploadingImage}
            onClick={closeEditor}
          >
            <X size={16} /> Close
          </button>
        </div>

        {draftStatus && (
          <p className="module-manager-notice" role="status" aria-live="polite">
            {draftStatus}
          </p>
        )}

        <div className="module-editor-card">
          <div className="module-editor-grid">
            <label>Module title
              <input
                value={editing.title || ''}
                onChange={(event) => updateModule('title', event.target.value)}
              />
            </label>
            <label>Module number
              <input
                value={editing.number || ''}
                onChange={(event) => updateModule('number', event.target.value)}
              />
            </label>
            <label>Short description
              <input
                value={editing.short || ''}
                onChange={(event) => updateModule('short', event.target.value)}
              />
            </label>
            <label>Icon name
              <input
                value={editing.icon || ''}
                onChange={(event) => updateModule('icon', event.target.value)}
              />
            </label>
            <label>Theme color
              <input
                value={editing.color || ''}
                onChange={(event) => updateModule('color', event.target.value)}
              />
            </label>
            <label>Sort order
              <input
                type="number"
                value={editing.sort_order ?? 999}
                onChange={(event) => updateModule('sort_order', Number(event.target.value))}
              />
            </label>
          </div>

          <label className="module-full-field">Module description
            <textarea
              rows="3"
              value={editing.description || ''}
              onChange={(event) => updateModule('description', event.target.value)}
            />
          </label>

          <label className="module-publish-toggle">
            <input
              type="checkbox"
              checked={Boolean(editing.is_published)}
              onChange={(event) => updateModule('is_published', event.target.checked)}
            />
            Publish module for students
          </label>
        </div>

        <div className="module-topics-heading">
          <h3>Topics ({editing.topics.length})</h3>
          <button type="button" className="primary-btn" onClick={addTopic} disabled={busy}>
            <Plus size={16} /> Add Topic
          </button>
        </div>

        {editing.topics.map((topic, index) => (
          <div className="module-topic-editor" key={topic.id || index}>
            <div className="module-topic-bar">
              <button
                type="button"
                className="module-topic-expand"
                onClick={() => setExpandedTopic(expandedTopic === index ? -1 : index)}
              >
                {expandedTopic === index ? <ChevronUp /> : <ChevronDown />}
                <strong>{topic.title || `Topic ${index + 1}`}</strong>
              </button>
              <button
                type="button"
                className="danger-icon-btn"
                disabled={uploadingImage || busy}
                onClick={() => removeTopic(index)}
                aria-label={`Delete topic ${topic.title || index + 1}`}
              >
                <Trash2 size={16} />
              </button>
            </div>

            {expandedTopic === index && (
              <div className="module-topic-fields">
                <label>Topic title
                  <input
                    value={topic.title || ''}
                    onChange={(event) => updateTopic(index, 'title', event.target.value)}
                  />
                </label>
                <label>Topic points
                  <input
                    type="number"
                    min="0"
                    value={topic.points ?? 0}
                    onChange={(event) => updateTopic(index, 'points', Math.max(0, Number(event.target.value)))}
                  />
                </label>

                <div className="module-images-heading">
                  <h4>Editable topic sections</h4>
                  <button type="button" className="secondary-btn" onClick={() => addSection(index)}>
                    <Plus size={15} /> Add Section
                  </button>
                </div>

                {(topic.sections || makeSections(topic)).map((section, sectionIndex) => (
                  <div className="module-image-editor" key={section.id || sectionIndex}>
                    <label>Section heading
                      <input
                        value={section.title || ''}
                        onChange={(event) => updateSection(index, sectionIndex, 'title', event.target.value)}
                        placeholder="Enter section heading"
                      />
                    </label>
                    <label>Content type
                      <select
                        value={section.type || 'text'}
                        onChange={(event) => updateSection(index, sectionIndex, 'type', event.target.value)}
                      >
                        <option value="text">Paragraph / text</option>
                        <option value="list">List (one item per line)</option>
                      </select>
                    </label>
                    <label>Section content
                      <textarea
                        rows="4"
                        value={
                          Array.isArray(section.content)
                            ? section.content.join('\n')
                            : section.content || ''
                        }
                        onChange={(event) => updateSection(
                          index,
                          sectionIndex,
                          'content',
                          section.type === 'list'
                            ? event.target.value.split('\n').filter(Boolean)
                            : event.target.value
                        )}
                        placeholder="Write the section content here..."
                      />
                    </label>
                    <div className="module-manager-actions">
                      <button type="button" className="secondary-btn" onClick={() => moveSection(index, sectionIndex, -1)}>
                        <ArrowUp size={15} /> Move up
                      </button>
                      <button type="button" className="secondary-btn" onClick={() => moveSection(index, sectionIndex, 1)}>
                        <ArrowDown size={15} /> Move down
                      </button>
                      <button type="button" className="danger-icon-btn" onClick={() => removeSection(index, sectionIndex)}>
                        <Trash2 size={15} /> Delete section
                      </button>
                    </div>
                  </div>
                ))}

                <div className="module-images-heading">
                  <h4><ImagePlus size={17} /> Topic images</h4>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => addImage(index)}
                    disabled={uploadingImage || busy}
                  >
                    <Plus size={15} /> Add Image
                  </button>
                </div>

                {(topic.images || []).map((image, imageIndex) => (
                  <div className="module-image-editor" key={image.id || imageIndex}>
                    <label>Upload image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={uploadingImage || busy}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = '';
                          if (file) uploadTopicImage(index, imageIndex, file);
                        }}
                      />
                      <small style={{ display: 'block', marginTop: 7, color: '#8ea8bc', fontSize: 11 }}>
                        PNG, JPG, WEBP or GIF · Maximum 10 MB
                      </small>
                    </label>

                    {uploadingImage && (
                      <div style={{ gridColumn: '1 / -1', color: '#73dff1', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Loader2 size={15} /> Uploading image...
                      </div>
                    )}

                    {image.src && (
                      <div style={{ gridColumn: '1 / -1', padding: 10, border: '1px solid rgba(123,173,203,.2)', borderRadius: 9, background: 'rgba(4,17,29,.35)' }}>
                        <img
                          src={image.src}
                          alt={image.title || `Topic image ${imageIndex + 1}`}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                          }}
                          style={{ display: 'block', width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 6 }}
                        />
                        <small style={{ display: 'block', marginTop: 7, color: '#75d9ae', fontSize: 11 }}>
                          Image selected. Save Module to publish this change.
                        </small>
                      </div>
                    )}

                    <label>Image title
                      <input
                        value={image.title || ''}
                        onChange={(event) => updateImage(index, imageIndex, 'title', event.target.value)}
                      />
                    </label>
                    <label>Caption
                      <input
                        value={image.caption || ''}
                        onChange={(event) => updateImage(index, imageIndex, 'caption', event.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="danger-icon-btn"
                      disabled={uploadingImage || busy}
                      onClick={() => removeImage(index, imageIndex)}
                    >
                      <Trash2 size={16} /> Remove image
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="module-editor-actions">
          <button
            type="button"
            className="secondary-btn"
            disabled={busy || uploadingImage}
            onClick={closeEditor}
          >
            Cancel
          </button>
          <button
            type="button"
            className="primary-btn"
            disabled={busy || uploadingImage}
            onClick={save}
          >
            {uploadingImage ? <Loader2 size={16} /> : <Save size={16} />}
            {uploadingImage ? 'Uploading image...' : busy ? 'Saving...' : 'Save Module'}
          </button>
        </div>

        {notice && <p className="module-manager-notice" role="status">{notice}</p>}
      </section>
    );
  }

  return (
    <section className="module-manager">
      <div className="module-manager-heading">
        <div>
          <span className="eyebrow">OWNER CONTROL</span>
          <h2>Learning Module Manager</h2>
          <p>Manage modules, topics, section headings, content and images.</p>
        </div>
        <button
          type="button"
          className="primary-btn"
          onClick={() => {
            setEditing(emptyModule());
            setExpandedTopic(0);
            setNotice('');
          }}
        >
          <Plus size={17} /> New Module
        </button>
      </div>

      {notice && <p className="module-manager-notice" role="status">{notice}</p>}

      <div className="module-manager-list">
        {modules.map((module) => (
          <article className="module-manager-item" key={module.id}>
            <div className="module-manager-item-info">
              <span className="module-manager-number">{module.number}</span>
              <div>
                <h3>{module.title}</h3>
                <p>
                  {module.topics?.length || 0} topics · {module.is_published ? 'Published' : 'Draft'}
                </p>
              </div>
            </div>
            <div className="module-manager-actions">
              <button type="button" className="secondary-btn" onClick={() => editModule(module)}>
                <Edit3 size={15} /> Edit
              </button>
              <button type="button" className="danger-icon-btn" disabled={busy} onClick={() => removeModule(module)}>
                <Trash2 size={16} />
              </button>
              {module.is_published ? <Eye size={17} /> : <EyeOff size={17} />}
            </div>
          </article>
        ))}
        {modules.length === 0 && <p>No modules found. Create your first module.</p>}
      </div>
    </section>
  );
}

