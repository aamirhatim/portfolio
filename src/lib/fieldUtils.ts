const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Retrieves a value from an object using a dot-notation path.
 * Supports up to one level of nesting (e.g. "degree.short").
 */
export const getFieldValue = (data: Record<string, unknown>, path: string): unknown => {
  if (!path.includes(".")) {
    if (FORBIDDEN_KEYS.has(path)) return undefined;
    return data[path];
  }
  const [root, child] = path.split(".");
  if (FORBIDDEN_KEYS.has(root) || FORBIDDEN_KEYS.has(child)) return undefined;
  const rootObj = data[root] as Record<string, unknown> | undefined;
  return rootObj ? rootObj[child] : undefined;
};

/**
 * Updates a value in an object using a dot-notation path.
 * Supports up to one level of nesting (e.g. "degree.short").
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
  return {
    ...data,
    [root]: {
      ...((data[root] as Record<string, unknown>) || {}),
      [child]: value,
    },
  };
};
