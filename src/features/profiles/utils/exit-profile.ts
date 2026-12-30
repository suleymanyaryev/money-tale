import { waitForWrites, writeAtExit } from '@/shared/profile/pending-writes'
import { clearTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { dropUnsavedWork } from '@/shared/profile/unsaved-work'
import { markExited } from '../logic/profile-list'
import { profileOfTab } from './open-profile'
import { readList, writeList } from './stored-list'

// Carries the id of a profile that every tab has to leave.
const exits = new BroadcastChannel('money-tale-exit')
exits.addEventListener('message', ({ data }) => {
  if (data === tabProfile()?.id) {
    void leave()
  }
})

// Back can bring a page back whole, as a browser keeps it: with all that it showed, or blank after
// an exit.
let putAwayWith: string | undefined
addEventListener('pagehide', () => {
  putAwayWith = tabProfile()?.id
})
addEventListener('pageshow', ({ persisted }) => {
  if (!persisted) {
    return
  }
  const closed = putAwayWith !== undefined && profileOfTab()?.id !== putAwayWith
  if (!closed && !document.body.hidden) {
    return
  }
  document.body.hidden = true
  dropUnsavedWork()
  location.reload()
})

// A write that never ends must not keep the tab open. A delete waits twice this long for a tab.
const writesMs = 5000

async function leave() {
  // Started while the tab still knows its profile.
  const atExit = writeAtExit()
  // Before the wait, so that the data and the key are not there while it lasts.
  document.body.hidden = true
  clearTabProfile()
  dropUnsavedWork()
  try {
    // A reload drops the writes still waiting, such as the text just typed in the quick line.
    await Promise.race([
      Promise.all([waitForWrites(), atExit]),
      new Promise((resolve) => setTimeout(resolve, writesMs)),
    ])
  } finally {
    location.assign('/')
  }
}

export function tellTabsToExit(id: string) {
  // For a tab that the message never reaches, as the browser discarded it.
  writeList(markExited(readList()!, id, crypto.randomUUID()))
  exits.postMessage(id)
}

export function exitProfile() {
  tellTabsToExit(tabProfile()!.id)
  void leave()
}
