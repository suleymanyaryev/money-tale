// PROTOTYPE (receipt scanning settings), variant A, "Rows": the group as every other group of
// Settings, one row per step in their order. A row whose time has not come is dimmed and says what
// it waits for.
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import type { Fake } from './fake-endpoint'
import {
  AdvancedToggle,
  Cleared,
  ConnectionTest,
  EffortField,
  ExtraHeaders,
  ImageTest,
  KeyField,
  ModelField,
  Notes,
  StyleChoice,
  TokenCap,
  UrlField,
} from './fields'

function Waiting({ on, until, children }: { on: boolean; until: string; children: ReactNode }) {
  return on ? children : <span className="text-muted opacity-60">{until}</span>
}

export function VariantA({ fake }: { fake: Fake }) {
  const { test, model, advanced } = fake.endpoint
  const tested = test === 'passed'
  return (
    <SettingGroup title="Receipt scanning">
      <SettingRow name="API style">
        <StyleChoice fake={fake} />
      </SettingRow>
      <SettingRow name="Base URL">
        <UrlField fake={fake} />
      </SettingRow>
      <SettingRow name="Key">
        <KeyField fake={fake} />
      </SettingRow>
      <SettingRow name="Connection">
        <span className="grid gap-2">
          <ConnectionTest fake={fake} />
          <Cleared fake={fake} />
        </span>
      </SettingRow>
      <div className={cn('grid gap-2', !tested && '*:*:first:opacity-60')}>
        <SettingRow name="Model">
          <Waiting on={tested} until="After the connection test">
            <ModelField fake={fake} />
          </Waiting>
        </SettingRow>
        <SettingRow name="Effort level">
          <Waiting on={tested} until="After the connection test">
            <EffortField fake={fake} />
          </Waiting>
        </SettingRow>
        <SettingRow name="Reads images">
          <Waiting on={tested && model !== ''} until="After a model is chosen">
            <ImageTest fake={fake} />
          </Waiting>
        </SettingRow>
      </div>
      <AdvancedToggle fake={fake} />
      {advanced && (
        <>
          <SettingRow name="Cap on reply tokens">
            <TokenCap fake={fake} />
          </SettingRow>
          <SettingRow name="Extra headers">
            <ExtraHeaders fake={fake} />
          </SettingRow>
        </>
      )}
      <Notes />
    </SettingGroup>
  )
}
