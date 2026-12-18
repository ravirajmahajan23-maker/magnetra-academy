
import { useEffect, useState } from 'react';
import { Save, X, Plus, Trash2, ImagePlus } from 'lucide-react';
import { saveLearningModule } from '../lib/learningModules.js';

const fieldStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '13px 14px',
  borderRadius: '9px',
  border: '1px solid #294158',
  background: '#071321',
  color: '#eaf2ff',
  font: 'inherit',
  outlineColor: '#36c8e2'
};

const labelStyle = {
  display: 'block',
  marginBottom: '8px',
  color: '#9db4c9',
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '1.2px',
  textTransform: 'uppercase'
};

const panelStyle = {
  padding: '22px',
  marginBottom: '18px',
  border: '1px solid rgba(110,170,210,0.2)',
  borderRadius: '14px',
  background: '#0c1b2b'
};

function TextField({ label, value, onChange, multiline = false, hint }) {
  return (
    <label style={{ display: 'block', marginBottom: '18px' }}>
      <span style={labelStyle}>{label}</span>
      {multiline ? (
        <textarea
          rows={4}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...fieldStyle, resize: 'vertical', lineHeight: 1.6 }}
        />
      ) : (
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          style={fieldStyle}
        />
      )}
      {hint && (
        <small style={{ display: 'block', color: '#8198ad', marginTop: 6 }}>
          {hint}
        </small>
      )}
    </label>
  );
}

function ListField({ label, items, onChange }) {
  return (
    <TextField
      label={label}
      multiline
      value={(items || []).join('\n')}
      onChange={(value) =>
        onChange(value.split('\n').map((item) => item.trim()).filter(Boolean))
      }
      hint="Enter one item per line."
    />
  );
}

export default function TopicEditor({
  module,
  topic,
  isOwner,
  onCancel,
  onSaved
}) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!topic) return;

    setDraft({
      ...topic,
      working: Array.isArray(topic.working) ? topic.working : [],
      applications: Array.isArray(topic.applications) ? topic.applications : [],
      advantages: Array.isArray(topic.advantages) ? topic.advantages : [],
      disadvantages: Array.isArray(topic.disadvantages) ? topic.disadvantages : [],
      images: Array.isArray(topic.images) ? topic.images : [],
      figure: topic.figure || { title: '', caption: '', src: '' },
      points: Number(topic.points || 0)
    });

    setError('');
    setSuccess('');
  }, [topic]);

  if (!isOwner || !module || !topic || !draft) return null;

  const update = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const updateFigure = (key, value) => {
    setDraft((current) => ({
      ...current,
      figure: { ...(current.figure || {}), [key]: value }
    }));
  };

  const updateImage = (index, key, value) => {
    setDraft((current) => ({
      ...current,
      images: current.images.map((image, i) =>
        i === index ? { ...image, [key]: value } : image
      )
    }));
  };

  const addImage = () => {
    setDraft((current) => ({
      ...current,
      images: [
        ...current.images,
        { title: '', caption: '', src: '' }
      ]
    }));
  };

  const removeImage = (index) => {
    setDraft((current) => ({
      ...current,
      images: current.images.filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    if (!isOwner) return;

    if (!draft.title.trim()) {
      setError('Topic title is required.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const updatedTopics = module.topics.map((item) => {
        const matches = item.id && topic.id
          ? item.id === topic.id
          : item.title === topic.title;

        return matches ? draft : item;
      });

      const savedModule = await saveLearningModule({
        ...module,
        topics: updatedTopics
      });

      setSuccess('Topic changes saved successfully.');
      if (onSaved) await onSaved(savedModule);
    } catch (err) {
      setError(err?.message || 'Could not save topic changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={{ margin: '22px 0 30px' }}>
      <div style={{
        ...panelStyle,
        borderColor: 'rgba(54,200,226,0.4)',
        boxShadow: '0 14px 40px rgba(0,0,0,0.16)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 22
        }}>
          <div>
            <span style={{
              color: '#36c8e2',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 2
            }}>
              OWNER EDITOR
            </span>
            <h2 style={{ margin: '7px 0 0', fontSize: 22 }}>
              Edit lesson topic
            </h2>
            <p style={{ color: '#91a8bd', margin: '7px 0 0', fontSize: 13 }}>
              Changes are saved to the academy database.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            title="Close editor"
            style={{
              ...fieldStyle,
              width: 42,
              height: 42,
              padding: 0,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={panelStyle}>
          <TextField
            label="Topic title"
            value={draft.title}
            onChange={(v) => update('title', v)}
          />
          <TextField
            label="Definition"
            multiline
            value={draft.definition}
            onChange={(v) => update('definition', v)}
          />
          <TextField
            label="Purpose / necessity"
            multiline
            value={draft.purpose}
            onChange={(v) => update('purpose', v)}
          />
          <TextField
            label="Construction"
            multiline
            value={draft.construction}
            onChange={(v) => update('construction', v)}
          />
          <TextField
            label="Working steps"
            multiline
            value={(draft.working || []).join('\n')}
            onChange={(v) =>
              update('working', v.split('\n').map((x) => x.trim()).filter(Boolean))
            }
            hint="Enter each working step on a separate line."
          />
          <TextField
            label="Formula"
            multiline
            value={draft.formula}
            onChange={(v) => update('formula', v)}
          />
          <ListField
            label="Applications"
            items={draft.applications}
            onChange={(v) => update('applications', v)}
          />
          <ListField
            label="Advantages"
            items={draft.advantages}
            onChange={(v) => update('advantages', v)}
          />
          <ListField
            label="Disadvantages / precautions"
            items={draft.disadvantages}
            onChange={(v) => update('disadvantages', v)}
          />
          <TextField
            label="Topic points"
            value={String(draft.points ?? 0)}
            onChange={(v) => update('points', Math.max(0, Number(v) || 0))}
          />
        </div>

        <div style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>Technical diagram</h3>
          <TextField
            label="Diagram title"
            value={draft.figure?.title}
            onChange={(v) => updateFigure('title', v)}
          />
          <TextField
            label="Diagram image path or URL"
            value={draft.figure?.src}
            onChange={(v) => updateFigure('src', v)}
            hint="Example: images/transformer-construction.webp"
          />
          <TextField
            label="Diagram caption"
            multiline
            value={draft.figure?.caption}
            onChange={(v) => updateFigure('caption', v)}
          />
        </div>

        <div style={panelStyle}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 18
          }}>
            <h3 style={{ margin: 0 }}>Additional images</h3>
            <button
              type="button"
              onClick={addImage}
              style={{
                border: '1px solid #287d91',
                background: 'rgba(54,200,226,0.1)',
                color: '#54d8eb',
                borderRadius: 8,
                padding: '9px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                cursor: 'pointer'
              }}
            >
              <ImagePlus size={15} /> Add image
            </button>
          </div>

          {draft.images.length === 0 && (
            <p style={{ color: '#91a8bd', fontSize: 13 }}>
              No additional images. Use Add image to include one or more.
            </p>
          )}

          {draft.images.map((image, index) => (
            <div
              key={index}
              style={{
                padding: 16,
                marginBottom: 14,
                border: '1px solid #294158',
                borderRadius: 10
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 14
              }}>
                <b>Image {index + 1}</b>
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: '#ff8585',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <TextField
                label="Image title"
                value={image.title}
                onChange={(v) => updateImage(index, 'title', v)}
              />
              <TextField
                label="Image path or URL"
                value={image.src}
                onChange={(v) => updateImage(index, 'src', v)}
                hint="Example: images/core-assembly.webp"
              />
              <TextField
                label="Image caption"
                multiline
                value={image.caption}
                onChange={(v) => updateImage(index, 'caption', v)}
              />
            </div>
          ))}
        </div>

        {error && (
          <p role="alert" style={{ color: '#ff8585', lineHeight: 1.5 }}>
            {error}
          </p>
        )}

        {success && (
          <p role="status" style={{ color: '#69dfad', lineHeight: 1.5 }}>
            {success}
          </p>
        )}

        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
          gap: 10
        }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              ...fieldStyle,
              width: 'auto',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={{
              border: 0,
              borderRadius: 9,
              padding: '13px 20px',
              background: '#36c8e2',
              color: '#04111b',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              cursor: saving ? 'wait' : 'pointer',
              opacity: saving ? 0.65 : 1
            }}
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save topic changes'}
          </button>
        </div>
      </div>
    </section>
  );
}
