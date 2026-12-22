// After a new version is deployed, a page that was already open still points at the OLD
// page files, which no longer exist. Reloading once fetches the new version.
//
// Guard against reload loops (e.g. the server is down, so the files are missing every time):
// reload automatically at most once every 15 seconds. Returns true if it reloaded.
const KEY = 'washio-auto-reload-at'
const MIN_GAP_MS = 15000

export function isOutdatedFilesError(error) {
  const msg = String(error?.message || error)
  return /dynamically imported module|Importing a module script failed|error loading dynamically|Outdated Optimize Dep|Unable to preload CSS/i.test(msg)
}

export function reloadForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0)
    if (Date.now() - last < MIN_GAP_MS) return false // just reloaded and it failed again: show a message instead
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return false // storage blocked: can't guard against loops, so don't auto-reload
  }
  window.location.reload()
  return true
}
