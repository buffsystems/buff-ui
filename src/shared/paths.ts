// A path as the machine it came from writes it (#1235). An absolute path's form says whose it is:
// `C:\…`, `C:/…` and `\\server\…` are Windows, where both signs separate; anywhere else `\` is a
// legal sign of a name and never cuts it. Pure.
export const isWindowsPath = (path: string): boolean => /^([a-z]:[\\/]|\\\\)/i.test(path)

/** The names a path is made of, from the root down. */
export const pathParts = (path: string): string[] =>
  path.split(isWindowsPath(path) ? /[\\/]/ : '/').filter(Boolean)

/** The file's or the folder's own name; a path without one — as it is. */
export const pathName = (path: string): string => pathParts(path).at(-1) ?? path

/**
 * The whole text is one Windows path — spaces and all — and not a command that begins with one:
 * no sign a name cannot hold, no ` -flag` or ` /flag`.
 */
export const isOneWindowsPath = (text: string): boolean =>
  isWindowsPath(text) && !/[:*?"<>|\n]/.test(text.slice(2)) && !/ [-/]/.test(text)
