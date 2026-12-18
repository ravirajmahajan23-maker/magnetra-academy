
import { useState } from 'react';
import {
  Plus, Trash2, Save, Edit3, ChevronDown, ChevronUp,
  ImagePlus, BookOpen, Eye, EyeOff, X
} from 'lucide-react';
import {
  saveLearningModule,
  deleteLearningModule
} from '../lib/learningModules.js';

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
  sort_order: 999,
});

export default function ModuleManager({ modules = [], onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [expandedTopic, setExpandedTopic] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const updateModule = (key, value) => {
    setEditing((current) => ({ ...current, [key]: value }));
  };

  const updateTopic = (index, key, value) => {
    setEditing((current) => ({
      ...current,
      topics: current.topics.map((topic, i) =>
        i === index ? { ...topic, [key]: value } : topic
      ),
    }));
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
      topics: [...current.topics, emptyTopic()],
    }));
    setExpandedTopic(editing.topics.length);
  };

  const removeTopic = (index) => {
    if (!window.confirm('Delete this topic?')) return;
    setEditing((current) => ({
      ...current,
      topics: current.topics.filter((_, i) => i !== index),
    }));
  };

  const addImage = (index) => {
    const topic = editing.topics[index];
    updateTopic(index, 'images', [
      ...(topic.images || []),
      { src: '', caption: '', title: '' },
    ]);
  };

  const updateImage = (topicIndex, imageIndex, key, value) => {
    const topic = editing.topics[topicIndex];
    const images = [...(topic.images || [])];
    images[imageIndex] = { ...images[imageIndex], [key]: value };
    updateTopic(topicIndex, 'images', images);
  };

  const removeImage = (topicIndex, imageIndex) => {
    const images = [...(editing.topics[topicIndex].images || [])];
    images.splice(imageIndex, 1);
    updateTopic(topicIndex, 'images', images);
  };

  const save = async () => {
    if (!editing.title.trim()) {
      setNotice('Enter a module title.');
      return;
    }

    setBusy(true);
    setNotice('');

    try {
      await saveLearningModule(editing);
      setEditing(null);
      setNotice('Module saved successfully.');
      await onRefresh?.();
    } catch (error) {
      setNotice(error.message || 'Could not save module.');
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
      setNotice(error.message || 'Could not delete module.');
    } finally {
      setBusy(false);
    }
  };

  const editModule = (module) => {
    setEditing({
      ...module,
      topics: (module.topics || []).map((topic) => ({
        ...topic,
        images: topic.images || [],
      })),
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
            <h2>{modules.some((m) => m.id === editing.id) ? 'Edit Module' : 'Create Module'}</h2>
          </div>
          <button className="secondary-btn" onClick={() => setEditing(null)}>
            <X size={16} /> Close
          </button>
        </div>

        <div className="module-editor-card">
          <div className="module-editor-grid">
            <label>Module title
              <input value={editing.title} onChange={(e) => updateModule('title', e.target.value)} placeholder="Transformer Theory" />
            </label>
            <label>Module number
              <input value={editing.number} onChange={(e) => updateModule('number', e.target.value)} placeholder="07" />
            </label>
            <label>Short description
              <input value={editing.short} onChange={(e) => updateModule('short', e.target.value)} />
            </label>
            <label>Icon name
              <input value={editing.icon} onChange={(e) => updateModule('icon', e.target.value)} />
            </label>
            <label>Theme color
              <input value={editing.color} onChange={(e) => updateModule('color', e.target.value)} />
            </label>
            <label>Sort order
              <input type="number" value={editing.sort_order} onChange={(e) => updateModule('sort_order', Number(e.target.value))} />
            </label>
          </div>

          <label className="module-full-field">Module description
            <textarea rows="3" value={editing.description} onChange={(e) => updateModule('description', e.target.value)} />
          </label>

          <label className="module-publish-toggle">
            <input type="checkbox" checked={editing.is_published} onChange={(e) => updateModule('is_published', e.target.checked)} />
            Publish module for students
          </label>
        </div>

        <div className="module-topics-heading">
          <h3>Topics ({editing.topics.length})</h3>
          <button className="primary-btn" onClick={addTopic}><Plus size={16} /> Add Topic</button>
        </div>

        {editing.topics.map((topic, index) => (
          <div className="module-topic-editor" key={topic.id || index}>
            <div className="module-topic-bar">
              <button className="module-topic-expand" onClick={() => setExpandedTopic(expandedTopic === index ? -1 : index)}>
                {expandedTopic === index ? <ChevronUp /> : <ChevronDown />}
                <strong>{topic.title || `Topic ${index + 1}`}</strong>
              </button>
              <button className="danger-icon-btn" onClick={() => removeTopic(index)} title="Delete topic"><Trash2 size={16} /></button>
            </div>

            {expandedTopic === index && (
              <div className="module-topic-fields">
                <label>Topic title
                  <input value={topic.title || ''} onChange={(e) => updateTopic(index, 'title', e.target.value)} />
                </label>
                <label>Definition
                  <textarea rows="3" value={topic.definition || ''} onChange={(e) => updateTopic(index, 'definition', e.target.value)} />
                </label>
                <label>Purpose
                  <textarea rows="2" value={topic.purpose || ''} onChange={(e) => updateTopic(index, 'purpose', e.target.value)} />
                </label>
                <label>Construction
                  <textarea rows="3" value={topic.construction || ''} onChange={(e) => updateTopic(index, 'construction', e.target.value)} />
                </label>
                <label>Working (one point per line)
                  <textarea rows="4" value={(topic.working || []).join('\n')} onChange={(e) => updateList(index, 'working', e.target.value)} />
                </label>
                <label>Formula
                  <textarea rows="2" value={topic.formula || ''} onChange={(e) => updateTopic(index, 'formula', e.target.value)} />
                </label>
                <label>Applications (one per line)
                  <textarea rows="3" value={(topic.applications || []).join('\n')} onChange={(e) => updateList(index, 'applications', e.target.value)} />
                </label>
                <label>Advantages (one per line)
                  <textarea rows="3" value={(topic.advantages || []).join('\n')} onChange={(e) => updateList(index, 'advantages', e.target.value)} />
                </label>
                <label>Disadvantages (one per line)
                  <textarea rows="3" value={(topic.disadvantages || []).join('\n')} onChange={(e) => updateList(index, 'disadvantages', e.target.value)} />
                </label>

                <label>Topic points
                  <input type="number" min="0" value={topic.points ?? 0} onChange={(e) => updateTopic(index, 'points', Math.max(0, Number(e.target.value)))} />
                </label>

                <div className="module-images-heading">
                  <h4><ImagePlus size={17} /> Topic images</h4>
                  <button className="secondary-btn" onClick={() => addImage(index)}><Plus size={15} /> Add Image</button>
                </div>

                {(topic.images || []).map((image, imageIndex) => (
                  <div className="module-image-editor" key={imageIndex}>
                    <label>Image path or URL
                      <input value={image.src || ''} placeholder="images/transformer.webp" onChange={(e) => updateImage(index, imageIndex, 'src', e.target.value)} />
                    </label>
                    <label>Image title
                      <input value={image.title || ''} onChange={(e) => updateImage(index, imageIndex, 'title', e.target.value)} />
                    </label>
                    <label>Caption
                      <input value={image.caption || ''} onChange={(e) => updateImage(index, imageIndex, 'caption', e.target.value)} />
                    </label>
                    <button className="danger-icon-btn" onClick={() => removeImage(index, imageIndex)}><Trash2 size={16} /> Remove image</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="module-editor-actions">
          <button className="secondary-btn" onClick={() => setEditing(null)}>Cancel</button>
          <button className="primary-btn" disabled={busy} onClick={save}>
            <Save size={16} /> {busy ? 'Saving...' : 'Save Module'}
          </button>
        </div>
        {notice && <p className="module-manager-notice">{notice}</p>}
      </section>
    );
  }

  return (
    <section className="module-manager">
      <div className="module-manager-heading">
        <div>
          <span className="eyebrow">OWNER CONTROL</span>
          <h2>Learning Module Manager</h2>
          <p>Manage modules, topics, images, points and publishing.</p>
        </div>
        <button className="primary-btn" onClick={() => setEditing(emptyModule())}>
          <Plus size={17} /> New Module
        </button>
      </div>

      {notice && <p className="module-manager-notice">{notice}</p>}

      <div className="module-manager-list">
        {modules.map((module) => (
          <article className="module-manager-item" key={module.id}>
            <div className="module-manager-item-info">
              <span className="module-manager-number">{module.number}</span>
              <div>
                <h3>{module.title}</h3>
                <p>{module.topics?.length || 0} topics · {module.is_published ? 'Published' : 'Draft'}</p>
              </div>
            </div>
            <div className="module-manager-actions">
              <button className="secondary-btn" onClick={() => editModule(module)}><Edit3 size={15} /> Edit</button>
              <button className="danger-icon-btn" onClick={() => removeModule(module)}><Trash2 size={16} /></button>
              {module.is_published ? <Eye size={17} /> : <EyeOff size={17} />}
            </div>
          </article>
        ))}
        {modules.length === 0 && <p>No modules found. Create your first module.</p>}
      </div>
    </section>
  );
}
