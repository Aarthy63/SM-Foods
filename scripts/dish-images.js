/**
 * Builds one unique image per dish in client/public/images/dishes/<slug>.svg.
 * Every dish gets its own file with the food name printed on it, so no two
 * dishes share the same picture. Run `npm run images:dishes` after editing the
 * menu, or whenever a new dish is added to the seed.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { seedData } from '../server/seed.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(here, '..', 'client', 'public', 'images', 'dishes')

const palettes = {
  'fried-rice-noodles': { from: '#FFF7EA', to: '#F7E1C2', ring: '#E7C89B', ink: '#3F2A16', accent: '#B4531A' },
  'indian-breads': { from: '#FFFBEF', to: '#F4E6C9', ring: '#E5D2AC', ink: '#3B2E17', accent: '#A16207' },
  'north-indian-gravy': { from: '#FFF2EC', to: '#F7D9CB', ring: '#E8BCA6', ink: '#40221B', accent: '#B3261E' },
  'grill-tandoori-bbq': { from: '#F8F2EA', to: '#E7D9C9', ring: '#D8C4AF', ink: '#33251A', accent: '#8A3B12' },
}

const fallback = { from: '#FFF8EF', to: '#F6E4CD', ring: '#E6CBA9', ink: '#38281A', accent: '#B4531A' }

const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char])

const hash = (value) => {
  let h = 0
  for (const char of String(value)) h = (h * 31 + char.charCodeAt(0)) % 1000003
  return h
}

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (next.length > maxChars && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function dishSvg(dish, category) {
  const palette = palettes[dish.categoryId] || fallback
  const seed = hash(dish.name)
  const variant = seed % 3
  const lines = wrap(dish.name, 15)
  const size = lines.length > 2 ? 62 : lines.length > 1 ? 74 : 84
  const lead = Math.round(size * 1.12)
  const blockTop = 300 - ((lines.length - 1) * lead) / 2
  const nameText = lines
    .map((line, index) => `<tspan x="64" y="${Math.round(blockTop + index * lead)}">${escapeXml(line)}</tspan>`)
    .join('')

  // Each dish gets its own plate position and rotation, so the artwork differs too.
  const plateX = [560, 300, 520][variant]
  const plateY = [250, 430, 470][variant]
  const plateR = [190, 150, 175][variant]
  const rotate = (seed % 24) - 12
  const dotCount = 5 + (seed % 4)
  const dots = Array.from({ length: dotCount }, (_, index) => {
    const angle = ((index * 360) / dotCount + (seed % 30)) * (Math.PI / 180)
    const radius = plateR * (0.42 + ((seed + index * 17) % 40) / 100)
    return `<circle cx="${Math.round(plateX + Math.cos(angle) * radius)}" cy="${Math.round(plateY + Math.sin(angle) * radius)}" r="${4 + ((seed + index) % 5)}" fill="${palette.accent}" opacity="0.16" />`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${escapeXml(dish.name)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${palette.from}" />
      <stop offset="1" stop-color="${palette.to}" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.85" />
      <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)" />
  <circle cx="${plateX}" cy="${plateY}" r="${plateR * 2}" fill="url(#glow)" />
  <g transform="rotate(${rotate} ${plateX} ${plateY})">
    <circle cx="${plateX}" cy="${plateY}" r="${plateR}" fill="#ffffff" opacity="0.72" />
    <circle cx="${plateX}" cy="${plateY}" r="${plateR - 14}" fill="none" stroke="${palette.ring}" stroke-width="2" />
    <circle cx="${plateX}" cy="${plateY}" r="${Math.round(plateR * 0.62)}" fill="none" stroke="${palette.ring}" stroke-width="1.5" opacity="0.8" />
    ${dots}
  </g>
  <rect x="64" y="66" width="26" height="26" rx="6" fill="none" stroke="${dish.veg ? '#1B7A3E' : '#B3261E'}" stroke-width="3" />
  <circle cx="77" cy="79" r="7" fill="${dish.veg ? '#1B7A3E' : '#B3261E'}" />
  <text x="104" y="87" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="4" fill="${palette.accent}" font-weight="700">${escapeXml(category.toUpperCase())}</text>
  <text font-family="Georgia, 'Times New Roman', serif" font-size="${size}" font-weight="700" fill="${palette.ink}">${nameText}</text>
  <rect x="64" y="452" width="72" height="4" rx="2" fill="${palette.accent}" opacity="0.7" />
  <text x="64" y="512" font-family="Helvetica, Arial, sans-serif" font-size="22" letter-spacing="3" fill="${palette.ink}" opacity="0.72">SM FOODS</text>
</svg>
`
}

const categoryName = (id) => seedData.categories.find((category) => category.id === id)?.name || 'SM FOODS'

fs.mkdirSync(outDir, { recursive: true })

const written = []
for (const dish of seedData.products) {
  const file = path.join(outDir, `${dish.id}.svg`)
  fs.writeFileSync(file, dishSvg(dish, categoryName(dish.categoryId)))
  written.push(`/images/dishes/${dish.id}.svg`)
}

console.log(`Wrote ${written.length} dish images to ${path.relative(process.cwd(), outDir)}`)
