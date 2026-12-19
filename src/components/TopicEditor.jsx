
import { useEffect, useRef, useState } from 'react';
import { Save, X, Plus, Trash2, ImagePlus, Upload } from 'lucide-react';
import { saveLearningModule } from '../lib/learningModules.js';
import { supabase } from '../lib/supabase.js';

const IMAGE_BUCKET = 'magnetra-topic-images';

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

function ImagePicker({ value, onFileSelected, uploading }) {
  const inputRef = useRef(null);

  return (
    <div style={{ marginBottom: 18 }}>
      <span style={labelStyle}>Select image file</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFileSelected(file);
          event.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        style={{
          width: '100%', minHeight: 90, border: '1px dashed #36a9c2',
          borderRadius: 10, background: 'rgba(54,200,226,0.06)',
          color: '#54d8eb', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 8,
          cursor: uploading ? 'wait' : 'pointer', font: 'inherit'
        }}
      >
        {uploading ? <Upload size={23} /> : <ImagePlus size={25} />}
        <b>{uploading ? 'Uploading image...' : 'Choose Image'}</b>
        <small style={{ color: '#91a8bd' }}>PNG, JPG, WEBP or GIF · Maximum 10 MB</small>
      </button>
      {value && (
        <div style={{ marginTop: 12, padding: 10, border: '1px solid #294158', borderRadius: 10 }}>
          <img src={value} alt="Selected image preview" style={{
            display: 'block', width: '100%', maxHeight: 260, objectFit: 'contain',
            borderRadius: 7, background: '#071321'
          }} />
          <p style={{ color: '#69dfad', fontSize: 12, marginBottom: 0 }}>Image uploaded. Save the topic to publish it.</p>
        </div>
      )}
    </div>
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
  const [uploadingCount, setUploadingCount] = useState(0);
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

  const uploadImage = async (file, onUploaded) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be smaller than 10 MB.');
      return;
    }

    setError('');
    setSuccess('');
    setUploadingCount((count) => count + 1);

    try {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, '-');
      const safePart = (value) => String(value || 'item').toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const path = `topics/${safePart(module.id || module.title)}/${safePart(topic.id || topic.title)}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      if (!data?.publicUrl) throw new Error('Could not create the image URL.');
      onUploaded(data.publicUrl);
      setSuccess('Image uploaded. Now save the topic changes.');
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploadingCount((count) => Math.max(0, count - 1));
    }
  };

  const handleSave = async () => {
    if (!isOwner) return;

    if (uploadingCount > 0) {
      setError('Please wait until image upload finishes.');
      return;
    }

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
          <ImagePicker
            value={draft.figure?.src}
            uploading={uploadingCount > 0}
            onFileSelected={(file) => uploadImage(file, (url) => updateFigure('src', url))}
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
              <ImagePicker
                value={image.src}
                uploading={uploadingCount > 0}
                onFileSelected={(file) => uploadImage(file, (url) => updateImage(index, 'src', url))}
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
            disabled={saving || uploadingCount > 0}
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
              cursor: saving || uploadingCount > 0 ? 'wait' : 'pointer',
              opacity: saving || uploadingCount > 0 ? 0.65 : 1
            }}
          >
            <Save size={16} />
            {uploadingCount > 0 ? 'Uploading image...' : saving ? 'Saving...' : 'Save topic changes'}
          </button>
        </div>
      </div>
    </section>
  );
}
