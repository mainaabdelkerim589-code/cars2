export type RequestCardKind = 'sourcing' | 'purchase' | 'customization'

export type RequestCardField = {
  label: string
  value: string
}

export type RequestCardDraft = {
  kind: RequestCardKind
  vehicleName: string
  year?: number | string
  image?: string | null
  vehicleId?: number
  returnPage: string
  fields: RequestCardField[]
  summary: string
}

export type RequestCardCopy = {
  brandLine: string
  cardTitle: string
  kindLabels: Record<RequestCardKind, string>
  reference: string
  created: string
  disclaimer: string
  imageUnavailable: string
  greeting: string
  vehicle: string
  summary: string
  attachManually: string
}

export type RequestCardImage = {
  reference: string
  date: string
  language: 'ar' | 'fr' | 'en'
  rtl: boolean
  kind: RequestCardKind
  vehicleName: string
  year?: number | string
  image?: string | null
  fields: RequestCardField[]
  copy: RequestCardCopy
}

const CARD_WIDTH = 1080
const SIDE = 76
const CONTENT_WIDTH = CARD_WIDTH - SIDE * 2
const IMAGE_HEIGHT = 480

export function createLocalRequestReference(now = new Date(), random = Math.random) {
  const date = [
    now.getFullYear().toString().slice(-2),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('')
  const randomPart = typeof crypto !== 'undefined' && 'getRandomValues' in crypto
    ? Array.from(crypto.getRandomValues(new Uint8Array(4)), value => value.toString(16).padStart(2, '0')).join('').toUpperCase()
    : Math.floor(random() * 0x100000000).toString(16).padStart(8, '0').toUpperCase()
  return `MV-${date}-${randomPart}`
}

export function buildRequestWhatsAppMessage(
  card: Pick<RequestCardImage, 'kind' | 'vehicleName' | 'year' | 'reference' | 'fields' | 'copy'>,
) {
  const kindLabel = card.copy.kindLabels[card.kind]
  const selectedSummary = card.fields.map(field => `${field.label}: ${field.value}`).join(' · ')
  const year = card.year ? ` (${card.year})` : ''
  return [
    card.copy.greeting,
    `${kindLabel}: ${card.vehicleName}${year}`,
    `${card.copy.reference}: ${card.reference}`,
    selectedSummary ? `${card.copy.summary}: ${selectedSummary}` : '',
    card.copy.attachManually,
  ].filter(Boolean).join('\n')
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }

    if (!line.includes(' ') && ctx.measureText(line).width > maxWidth) {
      let segment = ''
      for (const character of Array.from(line)) {
        if (segment && ctx.measureText(segment + character).width > maxWidth) {
          lines.push(segment)
          segment = character
        } else {
          segment += character
        }
      }
      line = segment
    }
  }

  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    if (/^https?:/i.test(source)) image.crossOrigin = 'anonymous'
    const timeout = window.setTimeout(() => reject(new Error('Image loading timed out')), 10000)
    image.onload = () => {
      window.clearTimeout(timeout)
      resolve(image)
    }
    image.onerror = () => {
      window.clearTimeout(timeout)
      reject(new Error('Image could not be loaded'))
    }
    image.src = source
  })
}

function drawCoverImage(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const sourceWidth = width / scale
  const sourceHeight = height / scale
  const sourceX = (image.naturalWidth - sourceWidth) / 2
  const sourceY = (image.naturalHeight - sourceHeight) / 2
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height)
}

export async function generateRequestCardPng(card: RequestCardImage): Promise<Blob> {
  if (typeof document === 'undefined') throw new Error('PNG generation requires a browser')
  if (document.fonts?.ready) await document.fonts.ready

  const measureCanvas = document.createElement('canvas')
  const measure = measureCanvas.getContext('2d')
  if (!measure) throw new Error('Canvas is unavailable in this browser')
  const direction = card.rtl ? 'rtl' : 'ltr'
  const fontFamily = '"Noto Naskh Arabic", "Noto Sans Arabic", Arial, sans-serif'
  const contentX = card.rtl ? CARD_WIDTH - SIDE : SIDE
  const fieldTextX = card.rtl ? CARD_WIDTH - SIDE - 24 : SIDE + 24
  const align: CanvasTextAlign = card.rtl ? 'right' : 'left'
  const valueFont = `500 30px ${fontFamily}`
  measure.font = valueFont
  measure.direction = direction

  const fieldLayouts = card.fields.map(field => ({
    field,
    lines: wrapText(measure, field.value, CONTENT_WIDTH - 48),
  }))
  const title = card.year ? `${card.vehicleName} · ${card.year}` : card.vehicleName
  const titleFont = `700 48px ${fontFamily}`
  measure.font = titleFont
  const titleLines = wrapText(measure, title, CONTENT_WIDTH)
  const lineHeight = 40
  const fieldHeights = fieldLayouts.map(({ lines }) => 52 + lines.length * lineHeight + 20)
  const footerHeight = 235
  const top = 142 + IMAGE_HEIGHT + 58 + 62 + 20 + 58 * titleLines.length
  const height = top + fieldHeights.reduce((sum, fieldHeight) => sum + fieldHeight, 0) + footerHeight
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is unavailable in this browser')
  ctx.direction = direction
  ctx.textAlign = align

  const background = ctx.createLinearGradient(0, 0, CARD_WIDTH, height)
  background.addColorStop(0, '#08090b')
  background.addColorStop(0.55, '#17191d')
  background.addColorStop(1, '#0b0c0e')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, CARD_WIDTH, height)

  ctx.strokeStyle = '#c9a66b'
  ctx.lineWidth = 2
  ctx.strokeRect(24, 24, CARD_WIDTH - 48, height - 48)
  ctx.fillStyle = '#c9a66b'
  ctx.beginPath()
  ctx.arc(SIDE + 25, 82, 25, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = `italic 32px Georgia, ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.fillText('M', SIDE + 25, 93)
  ctx.textAlign = align
  ctx.direction = direction
  ctx.font = `700 28px ${fontFamily}`
  ctx.fillStyle = '#f4f4f1'
  ctx.fillText('MOTORVERSE', card.rtl ? CARD_WIDTH - SIDE - 65 : SIDE + 65, 78)
  ctx.font = `500 18px ${fontFamily}`
  ctx.fillStyle = '#c9a66b'
  ctx.fillText(card.copy.brandLine, card.rtl ? CARD_WIDTH - SIDE - 65 : SIDE + 65, 106)

  const imageX = SIDE
  const imageY = 142
  const imageWidth = CONTENT_WIDTH
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(imageX, imageY, imageWidth, IMAGE_HEIGHT, 8)
  ctx.clip()
  ctx.fillStyle = '#24272d'
  ctx.fillRect(imageX, imageY, imageWidth, IMAGE_HEIGHT)
  let imageLoaded = false
  if (card.image) {
    try {
      const image = await loadImage(card.image)
      drawCoverImage(ctx, image, imageX, imageY, imageWidth, IMAGE_HEIGHT)
      imageLoaded = true
    } catch {
      imageLoaded = false
    }
  }
  if (!imageLoaded) {
    ctx.fillStyle = '#c9a66b'
    ctx.font = `600 24px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.direction = direction
    ctx.fillText(card.copy.imageUnavailable, CARD_WIDTH / 2, imageY + IMAGE_HEIGHT / 2)
  }
  ctx.restore()

  let y = imageY + IMAGE_HEIGHT + 58
  ctx.textAlign = align
  ctx.direction = direction
  ctx.font = `600 18px ${fontFamily}`
  ctx.fillStyle = '#c9a66b'
  ctx.fillText(card.copy.kindLabels[card.kind].toUpperCase(), contentX, y)
  y += 62
  ctx.font = titleFont
  ctx.fillStyle = '#f4f4f1'
  for (const line of titleLines) {
    ctx.fillText(line, contentX, y)
    y += 58
  }
  y += 20

  for (let index = 0; index < fieldLayouts.length; index += 1) {
    const { field, lines } = fieldLayouts[index]
    const fieldHeight = fieldHeights[index]
    ctx.fillStyle = '#202226'
    ctx.beginPath()
    ctx.roundRect(SIDE, y, CONTENT_WIDTH, fieldHeight - 10, 5)
    ctx.fill()
    ctx.fillStyle = '#c9a66b'
    ctx.font = `600 18px ${fontFamily}`
    ctx.textAlign = align
    ctx.direction = direction
    ctx.fillText(field.label, fieldTextX, y + 34)
    ctx.fillStyle = '#f4f4f1'
    ctx.font = valueFont
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      ctx.fillText(lines[lineIndex], fieldTextX, y + 76 + lineIndex * lineHeight)
    }
    y += fieldHeight
  }

  const footerY = y + 12
  ctx.strokeStyle = 'rgba(201,166,107,.65)'
  ctx.beginPath()
  ctx.moveTo(SIDE, footerY)
  ctx.lineTo(CARD_WIDTH - SIDE, footerY)
  ctx.stroke()
  ctx.font = `600 20px ${fontFamily}`
  ctx.fillStyle = '#c9a66b'
  ctx.textAlign = align
  ctx.direction = direction
  ctx.fillText(`${card.copy.reference}: ${card.reference}`, contentX, footerY + 45)
  ctx.font = `500 18px ${fontFamily}`
  ctx.fillStyle = '#b7b8ba'
  ctx.fillText(`${card.copy.created}: ${card.date}`, contentX, footerY + 80)
  ctx.font = `400 17px ${fontFamily}`
  const disclaimerLines = wrapText(ctx, card.copy.disclaimer, CONTENT_WIDTH)
  disclaimerLines.slice(0, 3).forEach((line, index) => {
    ctx.fillText(line, contentX, footerY + 124 + index * 25)
  })

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob)
      else reject(new Error('The browser could not create a PNG image'))
    }, 'image/png')
  })
}
