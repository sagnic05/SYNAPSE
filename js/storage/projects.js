// localStorage persistence with a small index of recent projects.
import { validateProject } from './validate.js';
const INDEX = 'synapse.index', LAST = 'synapse.last', key = (id) => `synapse.project.${id}`;

const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
function write(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch { throw new Error('Browser storage is full or blocked. Export JSON to keep your work.'); }
}

export const listProjects = () => read(INDEX, []).sort((a, b) => b.updated - a.updated);
export const lastProjectId = () => read(LAST, null);

export function saveProject(id, project) {
  write(key(id), project);
  const index = read(INDEX, []).filter((p) => p.id !== id);
  index.push({ id, name: project.name, nodes: project.nodes.length, updated: Date.now() });
  write(INDEX, index);
  write(LAST, id);
}
export function loadProject(id) {
  const raw = read(key(id), null);
  if (!raw) throw new Error('Project not found in this browser');
  return validateProject(raw);
}
export function deleteProject(id) {
  try { localStorage.removeItem(key(id)); } catch { /* storage blocked */ }
  write(INDEX, read(INDEX, []).filter((p) => p.id !== id));
}
export const readSettings = () => ({ snap: true, motion: true, intro: true, pace: 350, favourites: [], ...read('synapse.settings', {}) });
export const writeSettings = (s) => { try { write('synapse.settings', s); } catch { /* preferences are optional */ } };
