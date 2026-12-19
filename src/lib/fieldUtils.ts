const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Retrieves an own value from an object using a dot-notation path.
 * Supports up to one level of nesting (e.g. "degree.short"). Returns `undefined` for
 * forbidden prototype keys or inherited properties.
 */
export const getFieldValue = (data: Record<string, unknown>, path: string): unknown => {
  if (!isPlainObject(data)) return undefined;
  if (!path.includes(".")) {
    if (FORBIDDEN_KEYS.has(path) || !Object.hasOwn(data, path)) return undefined;
    return data[path];
  }
  const [root, child] = path.split(".");
  if (FORBIDDEN_KEYS.has(root) || FORBIDDEN_KEYS.has(child)) return undefined;
  if (!Object.hasOwn(data, root)) return undefined;
  const rootObj = data[root];
  if (!isPlainObject(rootObj) || !Object.hasOwn(rootObj, child)) return undefined;
  return rootObj[child];
};

/**
 * Returns a shallow copy with the value updated at a dot-notation path (up to one level deep).
 * Silently returns `data` unchanged for forbidden prototype keys.
 */
export const setFieldValue = (
  data: Record<string, unknown>,
  path: string,
  value: unknown
): Record<string, unknown> => {
  if (!path.includes(".")) {
    if (FORBIDDEN_KEYS.has(path)) return data;
    return { ...data, [path]: value };
  }
  const [root, child] = path.split(".");
  if (FORBIDDEN_KEYS.has(root) || FORBIDDEN_KEYS.has(child)) return data;
  const existingRoot = Object.hasOwn(data, root) && isPlainObject(data[root]) ? data[root] : {};
  return {
    ...data,
    [root]: {
      ...existingRoot,
      [child]: value,
    },
  };
};
