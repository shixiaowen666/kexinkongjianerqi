import fs from 'node:fs'
import path from 'node:path'

const files = process.argv.slice(2)

if (!files.length) {
  console.error('用法: node scripts/check-utf8.mjs <file> [...]')
  process.exit(1)
}

let failed = false

for (const file of files) {
  const abs = path.resolve(file)
  const buf = fs.readFileSync(abs)
  const hasBom = buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf
  const text = buf.toString('utf8')

  const issues: string[] = []
  if (hasBom) issues.push('UTF-8 BOM detected')
  if (text.includes('\uFFFD')) issues.push('replacement char U+FFFD')
  if (/[\u0080-\u009f]/.test(text)) issues.push('control chars in Latin-1 range')

  const gbkMojibake = /(?:^|[^\\])'[^']*[\u0400-\u04ff\u00c0-\u00ff]{2,}[^']*'/.test(text)
  if (gbkMojibake) issues.push('possible GBK mojibake in strings')

  if (issues.length) {
    failed = true
    console.error(`FAIL ${abs}: ${issues.join(', ')}`)
  } else {
    console.log(`OK ${abs}`)
  }
}

process.exit(failed ? 1 : 0)
