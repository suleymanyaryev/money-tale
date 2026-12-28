/**
 * Makes a release on `main`, by the rules at the top of CHANGELOG.md.
 *
 *   pnpm release <patch|minor|major> [--dry-run]
 *
 * It dates the "Unreleased" part of CHANGELOG.md, sets the version in package.json, commits
 * "Release X.Y.Z" and tags it vX.Y.Z. It never pushes: the pushed tag publishes the app, so it
 * prints that command instead. A dry run only prints what would be released.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

type Level = 'patch' | 'minor' | 'major'

const unreleasedHeading = '## [Unreleased]'
/** The heading on a line of its own, since the text above it names it too. */
const unreleasedLine = /^## \[Unreleased\]$/m
/** A release with only these groups is a patch. */
const patchGroups = new Set(['Fixed', 'Security'])

function isLevel(value: string | undefined): value is Level {
  return value === 'patch' || value === 'minor' || value === 'major'
}

export function bumpVersion(current: string, level: Level): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current)
  if (!match) {
    throw new Error(`The version "${current}" in package.json is not X.Y.Z.`)
  }
  const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number]
  const bumped = {
    major: [major + 1, 0, 0],
    minor: [major, minor + 1, 0],
    patch: [major, minor, patch + 1],
  }
  return bumped[level].join('.')
}

/** The text between the "Unreleased" heading and the release below it. */
export function unreleasedText(changelog: string): string {
  const heading = unreleasedLine.exec(changelog)
  if (!heading) {
    throw new Error(`CHANGELOG.md has no "${unreleasedHeading}" heading.`)
  }
  const rest = changelog.slice(heading.index + heading[0].length)
  const end = rest.search(/^## /m)
  return (end === -1 ? rest : rest.slice(0, end)).trim()
}

/** Never major: the groups of a changelog cannot show that. */
export function suggestLevel(text: string): 'patch' | 'minor' {
  const groups = Array.from(text.matchAll(/^### (.+)$/gm), (match) => match[1]?.trim() ?? '')
  return groups.every((group) => patchGroups.has(group)) ? 'patch' : 'minor'
}

export function datedChangelog(changelog: string, version: string, date: string): string {
  return changelog.replace(
    unreleasedLine,
    () => `${unreleasedHeading}\n\n## [${version}] - ${date}`,
  )
}

/** Changes only the version, so the rest of the file keeps its formatting. */
export function withVersion(packageJson: string, previous: string, next: string): string {
  const field = `"version": "${previous}"`
  if (!packageJson.includes(field)) {
    throw new Error(`package.json has no ${field} to replace.`)
  }
  return packageJson.replace(field, () => `"version": "${next}"`)
}

/** YYYY-MM-DD in local time, the date that the person releasing sees. */
export function localDate(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function git(...args: string[]): string {
  // eslint-disable-next-line sonarjs/no-os-command-from-path -- it runs the developer's own git, which has no fixed path
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`)
  }
  return result.stdout.trim()
}

function assertReady(tag: string) {
  const branch = git('branch', '--show-current')
  if (branch !== 'main') {
    throw new Error(`Releases are made on main, not on "${branch}".`)
  }
  if (git('status', '--porcelain') !== '') {
    throw new Error('There are uncommitted changes. Commit or stash them first.')
  }
  git('fetch', '--quiet', '--tags', 'origin', 'main')
  if (git('rev-list', 'HEAD..FETCH_HEAD') !== '') {
    throw new Error('GitHub has newer commits on main. Run git pull first.')
  }
  if (git('tag', '--list', tag) !== '') {
    throw new Error(`The tag ${tag} already exists.`)
  }
}

function release(level: Level, isDryRun: boolean) {
  const changelogPath = path.join(root, 'CHANGELOG.md')
  const packagePath = path.join(root, 'package.json')
  const changelog = readFileSync(changelogPath, 'utf8')
  const packageJson = readFileSync(packagePath, 'utf8')

  const { version: previous } = JSON.parse(packageJson) as { version: string }
  const next = bumpVersion(previous, level)
  const tag = `v${next}`
  const text = unreleasedText(changelog)
  if (text === '') {
    throw new Error(`"${unreleasedHeading}" in CHANGELOG.md is empty: there is nothing to release.`)
  }
  const suggested = suggestLevel(text)
  if (level !== 'major' && level !== suggested) {
    console.warn(`Warning: the groups in CHANGELOG.md suggest ${suggested}, not ${level}.`)
  }
  if (isDryRun) {
    console.log(`Would release ${previous} -> ${next} as ${tag}:\n\n${text}`)
    return
  }

  assertReady(tag)
  const date = localDate(new Date())
  writeFileSync(changelogPath, datedChangelog(changelog, next, date))
  writeFileSync(packagePath, withVersion(packageJson, previous, next))
  git('commit', '--quiet', '-m', `Release ${next}`, '--', 'CHANGELOG.md', 'package.json')
  git('tag', '-m', `Release ${next}`, tag)
  console.log(`Committed and tagged ${tag}. To publish it:\n`)
  console.log(`  git push --atomic origin main ${tag}`)
}

const root = path.join(import.meta.dirname, '..')

if (import.meta.main) {
  const [level, flag, ...rest] = process.argv.slice(2)
  if (!isLevel(level) || (flag !== undefined && flag !== '--dry-run') || rest.length > 0) {
    console.error('Usage: pnpm release <patch|minor|major> [--dry-run]')
    process.exitCode = 2
  } else {
    try {
      release(level, flag === '--dry-run')
    } catch (error) {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = 1
    }
  }
}
