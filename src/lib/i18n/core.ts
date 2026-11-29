// Translation entries are [arabic, english] pairs so both languages are
// always authored together — a missing language is a type error.
export type Pair = readonly [string, string];
export type Tree = { readonly [k: string]: Pair | Tree };

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;

export type Paths<T> = {
  [K in keyof T & string]: T[K] extends Pair ? K : Join<K, Paths<T[K]>>;
}[keyof T & string];

export function lookup(tree: Tree, path: string): Pair | undefined {
  let node: Pair | Tree | undefined = tree;
  for (const part of path.split(".")) {
    if (!node || Array.isArray(node)) return undefined;
    node = (node as Tree)[part];
  }
  return Array.isArray(node) ? (node as Pair) : undefined;
}

export function interpolate(s: string, params?: Record<string, string | number>) {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}
