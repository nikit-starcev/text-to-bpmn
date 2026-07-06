/**
 * BPMN DSL File Loading API
 *
 * Methods:
 *   loadFromPath(filePath)  — loads a .bpmn/.dsl file via the dev server API
 *   loadFromFile(file)       — loads content from a File object (browser File API)
 *   loadFromUrl(url)         — loads from any URL
 */

export async function loadFromPath(filePath) {
  const url = `/api/load?path=${encodeURIComponent(filePath)}`;
  const response = await fetch(url);
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(err.error || `Failed to load file: ${response.status}`);
  }
  return response.text();
}

export function loadFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

export async function loadFromUrl(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.status}`);
  }
  return response.text();
}

export async function listFiles(dir = '.') {
  const url = `/api/files?dir=${encodeURIComponent(dir)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to list files: ${response.status}`);
  }
  return response.json();
}