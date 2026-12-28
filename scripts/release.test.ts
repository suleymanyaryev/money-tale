import { describe, expect, it } from 'vitest'
import {
  bumpVersion,
  datedChangelog,
  localDate,
  suggestLevel,
  unreleasedText,
  withVersion,
} from './release'

const changelog = `# Changelog

A release dates \`## [Unreleased]\`, and this line is not the heading.

## [Unreleased]

### Fixed

- A fix.

## [1.2.0] - 2026-11-21

### Added

- A thing.
`

describe('bumpVersion', () => {
  it('raises one part and resets the parts after it', () => {
    expect(bumpVersion('1.2.3', 'patch')).toBe('1.2.4')
    expect(bumpVersion('1.2.3', 'minor')).toBe('1.3.0')
    expect(bumpVersion('1.2.3', 'major')).toBe('2.0.0')
  })

  it('refuses a version that is not X.Y.Z', () => {
    expect(() => bumpVersion('1.2.3-beta.1', 'patch')).toThrow('not X.Y.Z')
  })
})

describe('unreleasedText', () => {
  it('ends at the release below', () => {
    expect(unreleasedText(changelog)).toBe('### Fixed\n\n- A fix.')
  })

  it('reads to the end when there is no release yet', () => {
    expect(unreleasedText('## [Unreleased]\n\n### Added\n\n- New.\n')).toBe('### Added\n\n- New.')
  })

  it('refuses a changelog without the heading', () => {
    expect(() => unreleasedText('# Changelog\n')).toThrow('no "## [Unreleased]"')
  })
})

describe('suggestLevel', () => {
  it('suggests a patch for fixes only', () => {
    expect(suggestLevel('### Fixed\n\n- a\n\n### Security\n\n- b')).toBe('patch')
  })

  it('suggests a minor for any other group', () => {
    expect(suggestLevel('### Changed\n\n- a\n\n### Fixed\n\n- b')).toBe('minor')
  })
})

describe('datedChangelog', () => {
  it('dates the text under a new, empty "Unreleased"', () => {
    const dated = datedChangelog(changelog, '1.2.1', '2026-11-22')
    expect(dated).toContain('## [Unreleased]\n\n## [1.2.1] - 2026-11-22\n\n### Fixed\n\n- A fix.')
    expect(dated).toContain('A release dates `## [Unreleased]`, and this line')
    expect(unreleasedText(dated)).toBe('')
  })
})

describe('withVersion', () => {
  it('changes only the version', () => {
    expect(withVersion('{\n  "name": "app",\n  "version": "1.2.0"\n}\n', '1.2.0', '1.3.0')).toBe(
      '{\n  "name": "app",\n  "version": "1.3.0"\n}\n',
    )
  })

  it('refuses a file that does not hold the current version', () => {
    expect(() => withVersion('{}', '1.0.0', '1.0.1')).toThrow('no "version": "1.0.0"')
  })
})

describe('localDate', () => {
  it('pads the month and the day', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
