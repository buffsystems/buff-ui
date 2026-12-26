// A tall interactive visual for the stories (#1271): the page of the built-in `visual` plugin in
// short, and an answer with a list whose total stands under twenty-four rows.

/** Draws the block as far as it is written, and runs its scripts once it is whole. */
export const VISUAL_VIEW = `<div id="root"></div><script>
  buff.onBlock(function (block) {
    var root = document.getElementById('root')
    root.innerHTML = block.complete ? block.text : block.text.replace(/<script[\\s\\S]*$/i, '')
    if (!block.complete) return
    root.querySelectorAll('script').forEach(function (old) {
      var fresh = document.createElement('script')
      fresh.text = old.text
      old.replaceWith(fresh)
    })
  })
</script>`

const STYLE = `<style>
.vs-row{display:flex;gap:8px;padding:6px 2px;border-bottom:1px solid var(--color-border-primary)}
.vs-row span{flex:1}
</style>`
const row = (n: number) =>
  `<label class="vs-row"><input type="checkbox" value="${n * 10}"><span>Item ${n}</span>${n * 10}</label>`
const rows = (count: number) => Array.from({ length: count }, (_, i) => row(i + 1)).join('\n')
const END = `<p><strong id="vs-sum">Total: 0</strong></p>
<script>
document.getElementById('root').addEventListener('change', function () {
  var sum = 0
  document.querySelectorAll('.vs-row input:checked').forEach(function (box) { sum += +box.value })
  document.getElementById('vs-sum').textContent = 'Total: ' + sum
})
</script>`

const FENCE = '```'
/** Only the styles so far: nothing to look at yet. */
export const VISUAL_STARTED = `Here it is:\n\n${FENCE}visual\n${STYLE}`
/** Some rows are written, the scripts are not. */
export const VISUAL_WRITING = `${VISUAL_STARTED}\n${rows(5)}`
export const VISUAL_WHOLE = `${VISUAL_STARTED}\n${rows(24)}\n${END}\n${FENCE}\n\nTick what is yours.`
