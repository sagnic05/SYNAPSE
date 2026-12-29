// Small helpers for declaring node metadata. Execution lives in ../execution/ops.
export const port = (id, type = 'any', label = id, optional = false) => ({ id, type, label, optional });
export const opt = (id, type = 'any', label = id) => port(id, type, label, true);
export const num = (key, label, value, extra = {}) => ({ key, label, kind: 'number', value, ...extra });
export const text = (key, label, value) => ({ key, label, kind: 'text', value });
export const area = (key, label, value) => ({ key, label, kind: 'textarea', value });
export const bool = (key, label, value) => ({ key, label, kind: 'checkbox', value });
export const select = (key, label, options, value = options[0]) => ({ key, label, kind: 'select', options, value });
export const node = (title, description, inputs, outputs, fields = []) => ({ title, description, inputs, outputs, fields });
