import preview from '../../../../.storybook/preview'
import { usePwa } from '../stores/pwa'
import { useStorage } from '../stores/storage'
import { PwaSettings } from './pwa-settings'

const meta = preview.meta({
  component: PwaSettings,
  args: { createdAt: '2026-03-04T10:11:00' },
  parameters: { layout: 'padded' },
  decorators: [(Story) => <div className="grid max-w-2xl gap-8">{Story()}</div>],
})

const state = (persisted: boolean | undefined, offlineReady: boolean) => () => {
  useStorage.setState({ persisted })
  usePwa.setState({ offlineReady })
}

export const Protected = meta.story({ beforeEach: state(true, true) })

export const NotProtected = meta.story({ beforeEach: state(false, true) })

export const Checking = meta.story({ beforeEach: state(undefined, false) })
