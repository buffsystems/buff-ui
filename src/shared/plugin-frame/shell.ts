/*
  The empty page a plugin's frame opens at an address of its own (#1284). An iframe's `srcdoc`
  inherits the policy its app was served with; where that policy forbids inline scripts (`buff
  serve`), the plugin's page cannot run in it. So the app serves this page with the header
  `FRAME_SHELL_POLICY`: the frame opens it, asks the app for the plugin's page and becomes it.
*/

/** What the empty page says to the app once it can take the plugin's page. */
export const SHELL_READY = 'buff-frame-ready'

/** The header the empty page must be served with: an origin of its own, wherever it is opened. */
export const FRAME_SHELL_POLICY = 'sandbox allow-scripts'

/**
 * It takes a page only from the window around it, and only while its origin is no one's: served
 * without the header it stays empty rather than run a stranger's page as the app's.
 */
export const FRAME_SHELL = `<!doctype html>
<meta charset="utf-8">
<script>
if (self.origin === 'null' && parent !== self) {
  addEventListener('message', function (event) {
    if (event.source !== parent || !event.data || typeof event.data.page !== 'string') return
    document.open()
    document.write(event.data.page)
    document.close()
  })
  parent.postMessage({ type: '${SHELL_READY}' }, '*')
}
</script>
`
