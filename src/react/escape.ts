/**
 * Escape inside a modal layer (Dialog, Drawer) closes the layer — unless the key belongs to a
 * field that takes it for itself: an inline editor cancelling its edit, an open suggestion list.
 * Such a field (or a wrapper) carries `data-own-escape`; the layer then stays open.
 */
export function keepOwnEscape(event: KeyboardEvent): void {
  if (event.target instanceof Element && event.target.closest('[data-own-escape]'))
    event.preventDefault()
}
