#!/usr/bin/env node
/* eslint-disable no-console */

/**
 * Redmine Integration CLI for OpenSpec
 * Usage:
 *   node scripts/redmine.js <issueId>
 *   node scripts/redmine.js <issueId> --propose
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

// Simple .env.local / .env loader
function loadEnv() {
  const envFiles = ['.env.local', '.env']
  for (const envFile of envFiles) {
    const fullPath = path.join(ROOT_DIR, envFile)
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8')
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const eqIdx = trimmed.indexOf('=')
        if (eqIdx > 0) {
          const key = trimmed.slice(0, eqIdx).trim()
          const val = trimmed.slice(eqIdx + 1).trim()
          if (!process.env[key]) {
            process.env[key] = val
          }
        }
      }
    }
  }
}

loadEnv()

const REDMINE_BASE_URL = process.env.REDMINE_BASE_URL || 'https://redmine.opentrends.net'
const REDMINE_API_KEY = process.env.REDMINE_API_KEY

function printUsage() {
  console.log(`
\x1b[36mRedmine OpenSpec CLI Integration\x1b[0m
Usage:
  node scripts/redmine.js <issueId>                              Fetch and display issue details
  node scripts/redmine.js <issueId> --propose                    Scaffold change in local OpenSpec root
  node scripts/redmine.js <issueId> --propose --store <storeId>  Scaffold change in spec store (e.g. shraddha-specs)

Environment Configuration:
  REDMINE_BASE_URL   Base URL of Redmine (default: https://redmine.opentrends.net)
  REDMINE_API_KEY    Your Redmine API Key (set in .env.local)
`)
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 40)
}

export async function fetchIssue(issueId) {
  if (!REDMINE_API_KEY) {
    throw new Error('REDMINE_API_KEY is not defined. Please set REDMINE_API_KEY in .env.local')
  }

  const url = `${REDMINE_BASE_URL.replace(/\/+$/, '')}/issues/${issueId}.json?include=attachments`
  const res = await fetch(url, {
    headers: {
      'X-Redmine-API-Key': REDMINE_API_KEY,
      Accept: 'application/json',
    },
  })

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Unauthorized: Invalid REDMINE_API_KEY.')
    }
    if (res.status === 404) {
      throw new Error(`Issue #${issueId} not found on ${REDMINE_BASE_URL}.`)
    }
    throw new Error(`Redmine API request failed with status: ${res.status}`)
  }

  const data = await res.json()
  return data.issue
}

async function main() {
  const args = process.argv.slice(2)
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    printUsage()
    process.exit(0)
  }

  const issueId = args[0].replace(/^#/, '')
  if (!/^\d+$/.test(issueId)) {
    console.error(
      `\x1b[31mError: Invalid Redmine Issue ID: "${issueId}". Expected a number.\x1b[0m`,
    )
    process.exit(1)
  }

  const shouldPropose = args.includes('--propose')
  const storeIdx = args.indexOf('--store')
  const storeId = storeIdx !== -1 && args[storeIdx + 1] ? args[storeIdx + 1] : null

  try {
    console.log(`\x1b[34m[Redmine]\x1b[0m Fetching Issue #${issueId} from ${REDMINE_BASE_URL}...`)
    const issue = await fetchIssue(issueId)

    console.log('\n\x1b[32m✔ Issue Details Loaded Successfully\x1b[0m')
    console.log(`\x1b[1mID:\x1b[0m          #${issue.id}`)
    console.log(`\x1b[1mSubject:\x1b[0m     ${issue.subject}`)
    console.log(`\x1b[1mTracker:\x1b[0m     ${issue.tracker?.name ?? 'N/A'}`)
    console.log(`\x1b[1mStatus:\x1b[0m      ${issue.status?.name ?? 'N/A'}`)
    console.log(`\x1b[1mPriority:\x1b[0m    ${issue.priority?.name ?? 'N/A'}`)
    console.log(`\x1b[1mAssignee:\x1b[0m    ${issue.assigned_to?.name ?? 'Unassigned'}`)
    console.log(`\x1b[1mDescription:\x1b[0m\n${issue.description || '(No description provided)'}\n`)

    if (shouldPropose) {
      const changeSlug = `${issue.id}-${slugify(issue.subject)}`
      const storeFlag = storeId ? ` --store "${storeId}"` : ''
      const targetDesc = storeId ? `store "${storeId}"` : 'local workspace'
      console.log(
        `\x1b[34m[OpenSpec]\x1b[0m Scaffolding change "${changeSlug}" in ${targetDesc}...`,
      )

      const cmd = `npx openspec new change "${changeSlug}"${storeFlag}`
      const fallbackCmd = `openspec new change "${changeSlug}"${storeFlag}`

      try {
        execSync(cmd, {
          cwd: ROOT_DIR,
          stdio: 'inherit',
        })
      } catch {
        // Fallback to local openspec command if npx fails
        try {
          execSync(fallbackCmd, {
            cwd: ROOT_DIR,
            stdio: 'inherit',
          })
        } catch {
          console.warn(`Could not run openspec CLI automatically. Please run: ${fallbackCmd}`)
        }
      }

      console.log(
        `\n\x1b[32m✔ OpenSpec Change Ready:\x1b[0m ${changeSlug} ${storeId ? `(in store: ${storeId})` : ''}`,
      )
      console.log(
        `You can now run: \x1b[36m/opsx-apply ${changeSlug}${storeId ? ` --store ${storeId}` : ''}\x1b[0m to begin implementation.\n`,
      )
    }
  } catch (err) {
    console.error(`\x1b[31m[Redmine Error]\x1b[0m ${err.message}`)
    process.exit(1)
  }
}

if (process.argv[1] && process.argv[1].endsWith('redmine.js')) {
  main()
}
