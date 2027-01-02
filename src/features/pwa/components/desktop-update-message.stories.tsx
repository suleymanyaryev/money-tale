import preview from '../../../../.storybook/preview'
import { useDesktopUpdate, type DesktopUpdate } from '../stores/desktop-update'
import { DesktopUpdateMessage } from './desktop-update-message'

const meta = preview.meta({
  component: DesktopUpdateMessage,
  decorators: [(Story) => <div className="w-md max-w-full">{Story()}</div>],
})

const state = (update: DesktopUpdate) => () => {
  useDesktopUpdate.setState(update, true)
}

export const Found = meta.story({
  beforeEach: state({ status: 'found', version: '0.5.0', hidden: false }),
})

export const Downloading = meta.story({
  beforeEach: state({ status: 'installing', version: '0.5.0', share: 0.4, hidden: false }),
})

export const Installing = meta.story({
  beforeEach: state({ status: 'installing', version: '0.5.0', share: 1, hidden: false }),
})

export const Failed = meta.story({
  beforeEach: state({ status: 'install-failed', version: '0.5.0', hidden: false }),
})
