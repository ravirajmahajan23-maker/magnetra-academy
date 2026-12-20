import { useRef, useState } from 'react';
import {
  Plus, Trash2, Save, Edit3, ChevronDown, ChevronUp,
  ImagePlus, Eye, EyeOff, X, ArrowUp, ArrowDown,
  Upload, Image as ImageIcon
} from 'lucide-react';
import {
  saveLearningModule,
  deleteLearningModule
} from '../lib/learningModules.js';
import { supabase } from '../lib/supabase.js';

const IMAGE_BUCKET = 'magnetra-topic-images';
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MODULE_DRAFT_KEY = 'magnetra_module_manager_draft_v1';

// Restore a previously saved draft from this browser.
function getSavedModuleDraft() {
  try {
    const saved = window.localStorage.getItem(MODULE_DRAFT_KEY);

    if (!saved) return null;

    const parsed = JSON.parse(saved);

    if (
      parsed &&
      parsed.editing &&
      typeof parsed.editing === 'object' &&
      Array.isArray(parsed.editing.topics)
    ) {
      return parsed;
    }

    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.topics)
    ) {
      return {
        editing: parsed,
        expandedTopic: 0
      };
    }

    return null;
  } catch (error) {
    console.error('Could not restore module draft:', error);
    return null;
  }
}

const defaultSections = [
  { id: 'definition', title: 'Definition', type: 'text', content: '' },
  { id: 'purpose', title: 'Purpose', type: 'text', content: '' },
  { id: 'construction', title: 'Construction', type: 'text', content: '' },
  { id: 'working', title: 'Working Principle', type: 'list', content: [] },
  { id: 'formula', title: 'Formula', type: 'text', content: '' },
  { id: 'applications', title: 'Applications', type: 'list', content: [] },
  { id: 'advantages', title: 'Advantages', type: 'list', content: [] },
  { id: 'disadvantages', title: 'Disadvantages', type: 'list', content: [] },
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
  sections: defaultSections.map(section => ({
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

  return defaultSections.map(section => {
    const value = topic[section.id];

    return {
      ...section,
      content: value ?? (section.type === 'list' ? [] : '')
    };
  });
}

function syncSections(topic) {
  const updated = { ...topic };

  (topic.sections || []).forEach(section => {
    if (section.id && section.id !== 'custom') {
      updated[section.id] = section.content;
    }
  });

  return updated;
}

export default function ModuleManager({ modules = [], onRefresh }) {
  // Restore the saved draft when the editor mounts.
  const [initialDraft] = useState(() => getSavedModuleDraft());

  const [editingState, setEditingState] = useState(
    () => initialDraft?.editing ?? null
  );

  const [expandedTopicState, setExpandedTopicState] = useState(
    () => initialDraft?.expandedTopic ?? 0
  );

  // Refs always hold the latest values, including before React renders again.
  const editingRef = useRef(initialDraft?.editing ?? null);

  const expandedTopicRef = useRef(
    initialDraft?.expandedTopic ?? 0
  );

  const [busy, setBusy] = useState(false);
  const [uploadingImage, setUploadingImage] = useState('');

  const [notice, setNotice] = useState(
    () => initialDraft?.editing
      ? 'Previous unfinished draft restored automatically.'
      : ''
  );

  // Save the current draft directly to browser storage.
  const persistDraft = (nextEditing, nextExpandedTopic) => {
    try {
      if (nextEditing) {
        const draft = {
          editing: nextEditing,
          expandedTopic: nextExpandedTopic,
          savedAt: new Date().toISOString()
        };

        const serializedDraft = JSON.stringify(draft);

        window.localStorage.setItem(
          MODULE_DRAFT_KEY,
          serializedDraft
        );

        // Verify that the browser actually stored the draft.
        const storedDraft = window.localStorage.getItem(
          MODULE_DRAFT_KEY
        );

        if (storedDraft !== serializedDraft) {
          throw new Error('Draft verification failed.');
        }
      } else {
        window.localStorage.removeItem(MODULE_DRAFT_KEY);
      }

      return true;
    } catch (error) {
      console.error('Could not save module draft:', error);

      setNotice(
        'WARNING: Draft could not be saved in browser storage. Please save your module to Supabase.'
      );

      return false;
    }
  };

  // Custom editing setter:
  // updates the ref, React state and browser storage immediately.
  const setEditing = value => {
    const nextEditing =
      typeof value === 'function'
        ? value(editingRef.current)
        : value;

    editingRef.current = nextEditing;

    setEditingState(nextEditing);

    persistDraft(
      nextEditing,
      expandedTopicRef.current
    );
  };

  // Custom expanded-topic setter:
  // also preserves the latest editing data in browser storage.
  const setExpandedTopic = value => {
    const nextExpandedTopic =
      typeof value === 'function'
        ? value(expandedTopicRef.current)
        : value;

    expandedTopicRef.current = nextExpandedTopic;

    setExpandedTopicState(nextExpandedTopic);

    if (editingRef.current) {
      persistDraft(
        editingRef.current,
        nextExpandedTopic
      );
    }
  };

  // Current values used by the editor UI.
  const editing = editingState;
  const expandedTopic = expandedTopicState;

  const updateModule = (key, value) => {
    setEditing(current => ({
      ...current,
      [key]: value
    }));
  };

  const updateTopic = (index, key, value) => {
    setEditing(current => ({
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

  const addSection = index => {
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
      value.split('\n').map(item => item.trim()).filter(Boolean)
    );
  };

  const addTopic = () => {
    const newTopicIndex = editing.topics.length;

    setEditing(current => ({
      ...current,
      topics: [...current.topics, emptyTopic()]
    }));

    setExpandedTopic(newTopicIndex);
  };

  const removeTopic = index => {
    if (!window.confirm('Delete this topic?')) return;

    setEditing(current => ({
      ...current,
      topics: current.topics.filter((_, i) => i !== index)
    }));

    setExpandedTopic(current => {
      if (current === index) return Math.max(0, index - 1);
      if (current > index) return current - 1;
      return current;
    });
  };

  const addImage = index => {
    const topic = editing.topics[index];

    updateTopic(index, 'images', [
      ...(topic.images || []),
      { src: '', caption: '', title: '' }
    ]);
  };

  const updateImage = (topicIndex, imageIndex, key, value) => {
    setEditing(current => {
      const topics = [...current.topics];
      const topic = topics[topicIndex];
      const images = [...(topic.images || [])];

      images[imageIndex] = {
        ...images[imageIndex],
        [key]: value
      };

      topics[topicIndex] = {
        ...topic,
        images
      };

      return {
        ...current,
        topics
      };
    });
  };

  const uploadTopicImage = async (topicIndex, imageIndex, file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setNotice('Please select a valid image file.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setNotice('Image size must be 10 MB or less.');
      return;
    }

    const uploadKey = `${topicIndex}-${imageIndex}`;

    setUploadingImage(uploadKey);
    setNotice('');

    try {
      const extension = file.name.includes('.')
        ? file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')
        : 'webp';

      const safeExtension = extension || 'webp';

      const uniqueName = `topic-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${safeExtension}`;

      const filePath = `topic-images/${uniqueName}`;

      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(filePath);

      if (!data?.publicUrl) {
        throw new Error('Could not get the uploaded image URL.');
      }

      updateImage(
        topicIndex,
        imageIndex,
        'src',
        data.publicUrl
      );

      setNotice(
        'Image uploaded successfully. Save the module to keep the change.'
      );
    } catch (error) {
      setNotice(error.message || 'Image upload failed. Please try again.');
    } finally {
      setUploadingImage('');
    }
  };

  const removeImage = (topicIndex, imageIndex) => {
    const images = [...(editing.topics[topicIndex].images || [])];

    images.splice(imageIndex, 1);

    updateTopic(topicIndex, 'images', images);
  };

  const save = async () => {
    if (!(editing.title || '').trim()) {
      setNotice('Enter a module title.');
      return;
    }

    if (uploadingImage) {
      setNotice('Please wait until the image upload finishes.');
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

      // Remove the local draft only after Supabase confirms success.
      setEditing(null);
      setExpandedTopic(0);

      setNotice('Module saved successfully.');

      await onRefresh?.();
    } catch (error) {
      setNotice(error.message || 'Could not save module.');
    } finally {
      setBusy(false);
    }
  };

  const removeModule = async module => {
    if (!window.confirm(`Delete "${module.title}" and all its topics?`)) {
      return;
    }

    setBusy(true);
    setNotice('');

    try {
      await deleteLearningModule(module.id);

      setNotice('Module deleted.');

      await onRefresh?.();
    } catch (error) {
      setNotice(error.message || 'Could not delete module.');
    } finally {
      setBusy(false);
    }
  };

  const discardDraft = () => {
    if (
      editing &&
      !window.confirm(
        'Close the editor and discard this unfinished draft?'
      )
    ) {
      return;
    }

    setEditing(null);
    setExpandedTopic(0);
    setNotice('');
  };

  const editModule = module => {
    setEditing({
      ...module,
      topics: (module.topics || []).map(topic => ({
        ...topic,
        images: topic.images || [],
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
              {modules.some(m => m.id === editing.id)
                ? 'Edit Module'
                : 'Create Module'}
            </h2>

            <p>
              Your unfinished work is automatically saved in this browser.
            </p>
          </div>

          <button
            className="secondary-btn"
            onClick={discardDraft}
          >
            <X size={16} /> Close
          </button>
        </div>

        <div className="module-editor-card">
          <div className="module-editor-grid">
            <label>Module title
              <input
                value={editing.title || ''}
                onChange={e => updateModule('title', e.target.value)}
              />
            </label>

            <label>Module number
              <input
                value={editing.number || ''}
                onChange={e => updateModule('number', e.target.value)}
              />
            </label>

            <label>Short description
              <input
                value={editing.short || ''}
                onChange={e => updateModule('short', e.target.value)}
              />
            </label>

            <label>Icon name
              <input
                value={editing.icon || ''}
                onChange={e => updateModule('icon', e.target.value)}
              />
            </label>

            <label>Theme color
              <input
                value={editing.color || ''}
                onChange={e => updateModule('color', e.target.value)}
              />
            </label>

            <label>Sort order
              <input
                type="number"
                value={editing.sort_order ?? 999}
                onChange={e =>
                  updateModule('sort_order', Number(e.target.value))
                }
              />
            </label>
          </div>

          <label className="module-full-field">Module description
            <textarea
              rows="3"
              value={editing.description || ''}
              onChange={e =>
                updateModule('description', e.target.value)
              }
            />
          </label>

          <label className="module-publish-toggle">
            <input
              type="checkbox"
              checked={Boolean(editing.is_published)}
              onChange={e =>
                updateModule('is_published', e.target.checked)
              }
            />
            Publish module for students
          </label>
        </div>

        <div className="module-topics-heading">
          <h3>Topics ({editing.topics.length})</h3>

          <button className="primary-btn" onClick={addTopic}>
            <Plus size={16} /> Add Topic
          </button>
        </div>

        {editing.topics.map((topic, index) => (
          <div className="module-topic-editor" key={topic.id || index}>
            <div className="module-topic-bar">
              <button
                className="module-topic-expand"
                onClick={() =>
                  setExpandedTopic(
                    expandedTopic === index ? -1 : index
                  )
                }
              >
                {expandedTopic === index ? <ChevronUp /> : <ChevronDown />}

                <strong>
                  {topic.title || `Topic ${index + 1}`}
                </strong>
              </button>

              <button
                className="danger-icon-btn"
                onClick={() => removeTopic(index)}
              >
                <Trash2 size={16} />
              </button>
            </div>

            {expandedTopic === index && (
              <div className="module-topic-fields">
                <label>Topic title
                  <input
                    value={topic.title || ''}
                    onChange={e =>
                      updateTopic(index, 'title', e.target.value)
                    }
                  />
                </label>

                <label>Topic points
                  <input
                    type="number"
                    min="0"
                    value={topic.points ?? 0}
                    onChange={e =>
                      updateTopic(
                        index,
                        'points',
                        Math.max(0, Number(e.target.value))
                      )
                    }
                  />
                </label>

                <div className="module-images-heading">
                  <h4>Editable topic sections</h4>

                  <button
                    className="secondary-btn"
                    onClick={() => addSection(index)}
                  >
                    <Plus size={15} /> Add Section
                  </button>
                </div>

                {(topic.sections || makeSections(topic)).map(
                  (section, sectionIndex) => (
                    <div
                      className="module-image-editor"
                      key={section.id || sectionIndex}
                    >
                      <label>Section heading
                        <input
                          value={section.title || ''}
                          onChange={e =>
                            updateSection(
                              index,
                              sectionIndex,
                              'title',
                              e.target.value
                            )
                          }
                          placeholder="Enter section heading"
                        />
                      </label>

                      <label>Content type
                        <select
                          value={section.type || 'text'}
                          onChange={e =>
                            updateSection(
                              index,
                              sectionIndex,
                              'type',
                              e.target.value
                            )
                          }
                        >
                          <option value="text">Paragraph / text</option>
                          <option value="list">
                            List (one item per line)
                          </option>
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
                          onChange={e =>
                            updateSection(
                              index,
                              sectionIndex,
                              'content',
                              section.type === 'list'
                                ? e.target.value
                                    .split('\n')
                                    .filter(Boolean)
                                : e.target.value
                            )
                          }
                          placeholder="Write the section content here..."
                        />
                      </label>

                      <div className="module-manager-actions">
                        <button
                          className="secondary-btn"
                          onClick={() =>
                            moveSection(index, sectionIndex, -1)
                          }
                        >
                          <ArrowUp size={15} /> Move up
                        </button>

                        <button
                          className="secondary-btn"
                          onClick={() =>
                            moveSection(index, sectionIndex, 1)
                          }
                        >
                          <ArrowDown size={15} /> Move down
                        </button>

                        <button
                          className="danger-icon-btn"
                          onClick={() =>
                            removeSection(index, sectionIndex)
                          }
                        >
                          <Trash2 size={15} /> Delete section
                        </button>
                      </div>
                    </div>
                  )
                )}

                <div className="module-images-heading">
                  <h4>
                    <ImagePlus size={17} /> Topic images
                  </h4>

                  <button
                    className="secondary-btn"
                    onClick={() => addImage(index)}
                  >
                    <Plus size={15} /> Add Image
                  </button>
                </div>

                {(topic.images || []).map((image, imageIndex) => {
                  const uploadKey = `${index}-${imageIndex}`;
                  const isUploading = uploadingImage === uploadKey;

                  return (
                    <div
                      className="module-image-editor"
                      key={imageIndex}
                    >
                      <label>
                        <ImageIcon size={15} /> Select image from your device

                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          disabled={Boolean(uploadingImage) || busy}
                          onChange={e => {
                            const file = e.target.files?.[0];

                            if (file) {
                              uploadTopicImage(index, imageIndex, file);
                            }

                            e.target.value = '';
                          }}
                        />
                      </label>

                      {image.src && (
                        <div className="module-upload-preview">
                          <img
                            src={image.src}
                            alt={image.title || 'Topic image preview'}
                            style={{
                              display: 'block',
                              width: '100%',
                              maxWidth: '320px',
                              maxHeight: '220px',
                              objectFit: 'contain',
                              borderRadius: '10px',
                              marginTop: '10px'
                            }}
                          />

                          <p>Image uploaded / selected</p>
                        </div>
                      )}

                      {isUploading && (
                        <p className="module-manager-notice">
                          <Upload size={15} /> Uploading image...
                        </p>
                      )}

                      <label>Image title
                        <input
                          value={image.title || ''}
                          onChange={e =>
                            updateImage(
                              index,
                              imageIndex,
                              'title',
                              e.target.value
                            )
                          }
                        />
                      </label>

                      <label>Caption
                        <input
                          value={image.caption || ''}
                          onChange={e =>
                            updateImage(
                              index,
                              imageIndex,
                              'caption',
                              e.target.value
                            )
                          }
                        />
                      </label>

                      <button
                        className="danger-icon-btn"
                        disabled={isUploading}
                        onClick={() => removeImage(index, imageIndex)}
                      >
                        <Trash2 size={16} /> Remove image
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        <div className="module-editor-actions">
          <button
            className="secondary-btn"
            onClick={discardDraft}
          >
            Cancel
          </button>

          <button
            className="primary-btn"
            disabled={busy || Boolean(uploadingImage)}
            onClick={save}
          >
            <Save size={16} />
            {busy ? 'Saving...' : 'Save Module'}
          </button>
        </div>

        {notice && (
          <p className="module-manager-notice">{notice}</p>
        )}
      </section>
    );
  }

  return (
    <section className="module-manager">
      <div className="module-manager-heading">
        <div>
          <span className="eyebrow">OWNER CONTROL</span>
          <h2>Learning Module Manager</h2>
          <p>
            Manage modules, topics, section headings, content and images.
          </p>
        </div>

        <button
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

      {notice && (
        <p className="module-manager-notice">{notice}</p>
      )}

      <div className="module-manager-list">
        {modules.map(module => (
          <article className="module-manager-item" key={module.id}>
            <div className="module-manager-item-info">
              <span className="module-manager-number">
                {module.number}
              </span>

              <div>
                <h3>{module.title}</h3>

                <p>
                  {module.topics?.length || 0} topics ·{' '}
                  {module.is_published ? 'Published' : 'Draft'}
                </p>
              </div>
            </div>

            <div className="module-manager-actions">
              <button
                className="secondary-btn"
                onClick={() => editModule(module)}
              >
                <Edit3 size={15} /> Edit
              </button>

              <button
                className="danger-icon-btn"
                onClick={() => removeModule(module)}
              >
                <Trash2 size={16} />
              </button>

              {module.is_published ? <Eye size={17} /> : <EyeOff size={17} />}
            </div>
          </article>
        ))}

        {modules.length === 0 && (
          <p>No modules found. Create your first module.</p>
        )}
      </div>
    </section>
  );
}
