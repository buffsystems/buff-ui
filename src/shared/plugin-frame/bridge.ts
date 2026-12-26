/*
  The bridge (#595, #980): the script a client puts into a plugin's page before the plugin's
  own code. It gives the plugin `window.buff` and speaks the protocol for it, so a plugin
  author never sees the transport. Kept as text, not as a function turned into text: a phone's
  JavaScript engine does not keep function sources.

  Plain ES2017 on purpose — it runs in whatever web view the device has.
*/
export const BRIDGE_FUNCTION = `function (window, document) {
  var native = window.ReactNativeWebView
  var pending = {}
  var seq = 0
  var blockListeners = []
  var hostListeners = []
  var lastBlock = null
  var failedBlock = null
  var lastHeight = -1
  var touched = 0
  var problems = 0
  var host = { theme: 'light', locale: 'en', styles: { variables: {} }, state: undefined }

  function post(message) {
    message.jsonrpc = '2.0'
    if (native) native.postMessage(JSON.stringify(message))
    else window.parent.postMessage(message, '*')
  }
  function notify(method, params) {
    post({ method: method, params: params || {} })
  }
  function request(method, params) {
    return new Promise(function (resolve, reject) {
      var id = ++seq
      pending[id] = { resolve: resolve, reject: reject }
      post({ id: id, method: method, params: params || {} })
    })
  }
  function fail(error) {
    var text = String((error && error.message) || error)
    failedBlock = lastBlock
    notify('buff/notifications/error', { message: text.slice(0, 2000) })
  }
  // What did not stop the plugin but is still wrong; a test fails on it.
  function problem(text) {
    if (++problems > 20) return
    notify('buff/notifications/problem', { message: String(text).slice(0, 2000) })
  }
  function said(values) {
    return Array.prototype.map
      .call(values, function (value) {
        if (value && value.message) return value.message
        if (typeof value === 'string') return value
        try {
          return JSON.stringify(value)
        } catch (error) {
          return String(value)
        }
      })
      .join(' ')
  }

  function applyHost(context) {
    if (!context) return
    if (context.theme) host.theme = context.theme
    if (context.locale) host.locale = context.locale
    if ('state' in context) host.state = context.state
    var variables = (context.styles && context.styles.variables) || {}
    host.styles = { variables: variables }
    var root = document.documentElement
    for (var name in variables) root.style.setProperty(name, variables[name])
    root.setAttribute('data-theme', host.theme)
    if (root.classList) root.classList.toggle('dark', host.theme === 'dark')
    root.setAttribute('lang', host.locale)
    root.style.colorScheme = host.theme
    hostListeners.forEach(function (listener) {
      try {
        listener(host)
      } catch (error) {
        fail(error)
      }
    })
  }

  // An unfinished block may not parse yet: its errors are the plugin's to ignore, not the
  // person's to see. A finished block either draws or fails aloud.
  function deliver(block) {
    lastBlock = block
    var runs = blockListeners.map(function (listener) {
      try {
        return Promise.resolve(listener(block))
      } catch (error) {
        return Promise.reject(error)
      }
    })
    Promise.all(runs).then(
      function () {
        measure()
        // A page that listens to no block has drawn nothing: it is not «rendered». Nor is a block
        // whose own script failed: that error is not the listener's, which ends well (#1271).
        if (block.complete && lastBlock === block && failedBlock !== block && runs.length)
          notify('buff/notifications/rendered', { height: lastHeight })
      },
      function (error) {
        if (block.complete && lastBlock === block) fail(error)
      },
    )
  }

  function receive(message) {
    if (typeof message === 'string') {
      try {
        message = JSON.parse(message)
      } catch (error) {
        return
      }
    }
    if (!message || message.jsonrpc !== '2.0') return
    if (message.id !== undefined && !message.method) {
      var waiting = pending[message.id]
      if (!waiting) return
      delete pending[message.id]
      if (message.error) waiting.reject(new Error(message.error.message || 'refused'))
      else waiting.resolve(message.result)
      return
    }
    if (message.method === 'buff/notifications/block') deliver(message.params)
    if (message.method === 'ui/notifications/host-context-changed') applyHost(message.params)
  }

  function measure() {
    var height = Math.ceil(document.documentElement.getBoundingClientRect().height)
    if (height === lastHeight) return
    lastHeight = height
    notify('ui/notifications/size-changed', { height: height })
  }

  function gesture(event) {
    if (event.isTrusted) touched = Date.now()
  }
  ;['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (name) {
    window.addEventListener(name, gesture, true)
  })

  window.buff = {
    get host() {
      return host
    },
    get state() {
      return host.state
    },
    onBlock: function (listener) {
      blockListeners.push(listener)
      if (lastBlock) deliver(lastBlock)
    },
    onHost: function (listener) {
      hostListeners.push(listener)
    },
    sendMessage: function (text) {
      if (Date.now() - touched > 5000)
        return Promise.reject(new Error('A message is sent only when the person clicks or types in the plugin.'))
      return request('ui/message', { role: 'user', content: { type: 'text', text: String(text) } })
    },
    updateContext: function (text) {
      var content = text === null || text === undefined || text === '' ? [] : [{ type: 'text', text: String(text) }]
      return request('ui/update-model-context', { content: content })
    },
    openLink: function (url) {
      return request('ui/open-link', { url: String(url) })
    },
    setState: function (state) {
      host.state = state
      notify('buff/notifications/state', { state: state })
    },
  }

  window.__buffReceive = receive
  window.addEventListener('message', function (event) {
    if (!native && event.source === window.parent) receive(event.data)
  })
  // Capture: a picture, a script or a style that did not load says so only on its own element.
  window.addEventListener(
    'error',
    function (event) {
      var target = event.target
      if (target && target !== window && target.tagName) {
        problem('Could not load ' + (target.src || target.href || target.tagName.toLowerCase()))
        return
      }
      fail(event.error || event.message)
    },
    true,
  )
  window.addEventListener('securitypolicyviolation', function (event) {
    problem('Blocked by the page policy: ' + event.violatedDirective + ' ' + (event.blockedURI || ''))
  })
  var consoleError = window.console && window.console.error
  if (consoleError)
    window.console.error = function () {
      problem('console.error: ' + said(arguments))
      return consoleError.apply(window.console, arguments)
    }
  window.addEventListener('unhandledrejection', function (event) {
    fail(event.reason)
  })
  window.addEventListener('load', measure)
  if (window.ResizeObserver) new window.ResizeObserver(measure).observe(document.documentElement)

  request('ui/initialize', { protocolVersion: '2026-01-26', appCapabilities: {} }).then(function (result) {
    applyHost(result && result.hostContext)
    notify('ui/notifications/initialized')
  })
}`

/** The bridge as a script body for the plugin's page. */
export const BRIDGE = `(${BRIDGE_FUNCTION})(window, document)`
