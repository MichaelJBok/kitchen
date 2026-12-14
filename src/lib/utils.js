const UNICODE_FRACS = {
  '¼': 1/4, '½': 1/2, '¾': 3/4,
  '⅓': 1/3, '⅔': 2/3,
  '⅕': 1/5, '⅖': 2/5, '⅗': 3/5, '⅘': 4/5,
  '⅙': 1/6, '⅚': 5/6,
  '⅛': 1/8, '⅜': 3/8, '⅝': 5/8, '⅞': 7/8,
}
const UF = Object.keys(UNICODE_FRACS).join('')

// One quantity: "1 1/2", "1½", "1 ½", "½", "1/2", "1.5", ".5", "2"
const QTY = `\\d+(?:\\s*[${UF}]|\\s+\\d+\\/\\d+)|[${UF}]|\\d+\\/\\d+|\\d*\\.\\d+|\\d+`
// A leading quantity or range ("3-4", "1½–2"), then the rest of the amount
const AMT_RE = new RegExp(`^(${QTY})(?:\\s*([-–])\\s*(${QTY}))?\\s*(.*)$`)

export function parseQty(s) {
  s = s.trim()
  const uni = new RegExp(`^(\\d*)\\s*([${UF}])$`).exec(s)
  if (uni) return (uni[1] ? +uni[1] : 0) + UNICODE_FRACS[uni[2]]
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s)
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3]
  const frac = /^(\d+)\/(\d+)$/.exec(s)
  if (frac) return +frac[1] / +frac[2]
  const n = parseFloat(s)
  return isNaN(n) ? null : n
}

// Kitchen-friendly fractions, written the way the recipes are (e.g. "1½")
const SNAP = [[0, ''], [1/8, '⅛'], [1/4, '¼'], [1/3, '⅓'], [3/8, '⅜'], [1/2, '½'],
  [5/8, '⅝'], [2/3, '⅔'], [3/4, '¾'], [7/8, '⅞'], [1, '']]

export function formatQty(n) {
  if (Math.abs(n - Math.round(n)) < 0.02 && Math.round(n) > 0) return String(Math.round(n))
  const w = Math.floor(n), r = n - w
  let best = SNAP[0]
  for (const c of SNAP) if (Math.abs(r - c[0]) < Math.abs(r - best[0])) best = c
  if (Math.abs(r - best[0]) < 0.04) {
    const whole = w + (best[0] === 1 ? 1 : 0)
    if (best[1]) return whole > 0 ? `${whole}${best[1]}` : best[1]
    if (whole > 0) return String(whole)
  }
  return parseFloat(n.toFixed(2)).toString()
}

export function scaleAmt(s, factor) {
  if (factor === 1 || !s) return s
  const m = AMT_RE.exec(s.trim())
  if (!m) return s
  const a = parseQty(m[1])
  if (a === null) return s
  let out = formatQty(a * factor)
  if (m[3]) {
    const b = parseQty(m[3])
    if (b === null) return s
    out += m[2] + formatQty(b * factor)
  }
  return out + (m[4] ? ' ' + m[4] : '')
}

export function resizeImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        let w = img.width, h = img.height
        if (w > 1200) { h = Math.round(h * 1200 / w); w = 1200 }
        if (h > 900) { w = Math.round(w * 900 / h); h = 900 }
        const canvas = document.createElement('canvas')
        canvas.width = w; canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.82)
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })
}
