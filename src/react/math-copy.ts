// A copy of a text with formulas (#1029) takes each formula as its LaTeX source: what the page
// draws for it is glyphs that paste as noise.

const MATH = '[data-md-math]'

/** The formula a node is in, if any. */
const mathOf = (node: Node): Element | null =>
  (node instanceof Element ? node : node.parentElement)?.closest(MATH) ?? null

/**
 * The selected text of `root` with its formulas as their source; null — the selection holds no
 * formula of this text, and the browser's own copy is right.
 */
export function selectedSource(root: HTMLElement): string | null {
  const doc = root.ownerDocument
  const selection = doc.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0).cloneRange()
  if (![...root.querySelectorAll(MATH)].some((el) => range.intersectsNode(el))) return null
  // A selection that starts or ends inside a formula takes the formula whole.
  const first = mathOf(range.startContainer)
  if (first) range.setStartBefore(first)
  const last = mathOf(range.endContainer)
  if (last) range.setEndAfter(last)
  // Drawn off the page with the text's own classes, so its blocks break lines as they do there.
  const box = doc.createElement('div')
  box.className = root.className
  box.style.cssText = 'position:fixed;left:-99999px;top:0;width:60rem;pointer-events:none'
  box.append(range.cloneContents())
  // The element stays, so a formula set apart keeps lines of its own in the copy.
  for (const el of box.querySelectorAll<HTMLElement>(MATH)) el.textContent = el.dataset.mdMath ?? ''
  for (const bar of box.querySelectorAll('.ui-codeblock__bar')) bar.remove()
  doc.body.append(box)
  const text = (box as { innerText?: string }).innerText ?? box.textContent ?? ''
  box.remove()
  return text
}
