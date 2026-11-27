// The translator every face hands its screens (#629, #969): a key and its variables in, words out.
export type Translate = (key: string, vars?: Record<string, string | number>) => string
