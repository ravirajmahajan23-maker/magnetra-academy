
import { courseCategories } from '../data/course.js';
import { supabase } from './supabase.js';

const TABLE = 'learning_modules';

function cleanImagePath(src = '') {
  const base = import.meta.env.BASE_URL || '/';
  return src.startsWith(base) ? src.slice(base.length) : src;
}

function prepareTopics(topics = []) {
  return topics.map((topic) => ({
    ...topic,
    points: Number(topic.points ?? 0),
    images: (topic.images || []).map((image) => ({
      ...image,
      src: cleanImagePath(image.src),
    })),
    figure: topic.figure
      ? { ...topic.figure, src: cleanImagePath(topic.figure.src) }
      : topic.figure,
  }));
}

function restoreTopics(topics = []) {
  const base = import.meta.env.BASE_URL || '/';

  return topics.map((topic) => ({
    ...topic,
    points: Number(topic.points ?? 0),
    images: (topic.images || []).map((image) => ({
      ...image,
      src: image.src?.startsWith('http') || image.src?.startsWith(base)
        ? image.src
        : `${base}${image.src || ''}`,
    })),
    figure: topic.figure
      ? {
          ...topic.figure,
          src: topic.figure.src?.startsWith('http') ||
            topic.figure.src?.startsWith(base)
            ? topic.figure.src
            : `${base}${topic.figure.src || ''}`,
        }
      : topic.figure,
  }));
}

function prepareModule(module, index) {
  return {
    id: module.id,
    number: module.number,
    title: module.title,
    short: module.short || '',
    icon: module.icon || 'BookOpen',
    color: module.color || 'blue',
    description: module.description || '',
    topics: prepareTopics(module.topics || []),
    is_published: true,
    sort_order: index,
  };
}

export async function loadLearningModules({ isOwner = false } = {}) {
  if (!supabase) {
    return { data: [], error: new Error('Supabase is not configured.') };
  }

  try {
    let { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw error;

    // Seed the six original modules only when the table is empty.
    // Existing owner edits are never overwritten.
    if (isOwner && (!data || data.length === 0)) {
      const initialModules = courseCategories.map(prepareModule);

      const result = await supabase
        .from(TABLE)
        .insert(initialModules)
        .select('*');

      if (result.error) throw result.error;
      data = result.data || [];
    }

    return {
      data: (data || []).map((module) => ({
        ...module,
        topics: restoreTopics(module.topics || []),
      })),
      error: null,
    };
  } catch (error) {
    return { data: [], error };
  }
}

export async function saveLearningModule(module) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const payload = {
    id: module.id,
    number: module.number,
    title: module.title,
    short: module.short || '',
    icon: module.icon || 'BookOpen',
    color: module.color || 'blue',
    description: module.description || '',
    topics: prepareTopics(module.topics || []),
    is_published: Boolean(module.is_published),
    sort_order: Number(module.sort_order || 0),
  };

  const { data, error } = await supabase
    .from(TABLE)
    .upsert(payload)
    .select('*')
    .single();

  if (error) throw error;

  return {
    ...data,
    topics: restoreTopics(data.topics || []),
  };
}

export async function deleteLearningModule(id) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', id);

  if (error) throw error;
}
