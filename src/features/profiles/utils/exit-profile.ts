import { waitForWrites } from '@/shared/profile/pending-writes'
import { clearTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { markExited } from '../logic/profile-list'
import { readList, writeList } from './stored-list'

// Carries the id of a profile that every tab has to leave.
const exits = new BroadcastChannel('money-tale-exit')
exits.addEventListener('message', ({ data }) => {
  if (data === tabProfile()?.id) {
    void leave()
  }
})

async function leave() {
  try {
    // A reload drops the writes still waiting, such as the text just typed in the quick line.
    await waitForWrites()
  } finally {
    clearTabProfile()
    // Back can bring this page back whole, as a browser keeps it, so it is kept blank and then
    // started over.
    document.body.hidden = true
    addEventListener('pageshow', (event) => {
      if (event.persisted) {
        location.reload()
      }
    })
    location.assign('/')
  }
}

/** The other tabs that have this profile open leave it. This one is not told. */
export function tellTabsToExit(id: string) {
  // For a tab that the message never reaches, as the browser discarded it.
  writeList(markExited(readList()!, id, crypto.randomUUID()))
  exits.postMessage(id)
}

export function exitProfile() {
  tellTabsToExit(tabProfile()!.id)
  void leave()
}
