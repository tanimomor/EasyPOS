/** Makes text safe inside a LIKE pattern: a typed % or _ means itself. */
export const likeContains = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
