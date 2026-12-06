import { useEffect, useMemo, useState } from 'react'
import {
  buildRequestWhatsAppMessage,
  createLocalRequestReference,
  generateRequestCardPng,
  type RequestCardCopy,
  type RequestCardDraft,
  type RequestCardImage,
  type RequestCardKind,
} from '../lib/request-card'

type Props = {
  draft: RequestCardDraft
  language: 'ar' | 'fr' | 'en'
  rtl: boolean
  copy: RequestCardCopy & {
    preview: string
    details: string
    additionalDetails: string
    additionalDetailsPlaceholder: string
    download: string
    sendWhatsApp: string
    generating: string
    generationError: string
    localReferenceNote: string
    back: string
    purchaseDisclaimer: string
    sourcingDisclaimer: string
    customizationDisclaimer: string
  }
  onBack: () => void
}

export default function SmartVehicleRequestCard({ draft, language, rtl, copy, onBack }: Props) {
  const [reference] = useState(createLocalRequestReference)
  const [createdAt] = useState(() => new Date())
  const [additionalDetails, setAdditionalDetails] = useState('')

  const fields = useMemo(() => {
    const additional = additionalDetails.trim()
      ? [{ label: copy.additionalDetails, value: additionalDetails.trim() }]
      : []
    return [...draft.fields, ...additional]
  }, [additionalDetails, copy.additionalDetails, draft.fields])

  const card = useMemo(() => ({
    reference,
    date: new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(createdAt),
    language,
    rtl,
    kind: draft.kind,
    vehicleName: draft.vehicleName,
    year: draft.year,
    image: draft.image,
    fields,
    copy: {
      brandLine: copy.brandLine,
      cardTitle: copy.cardTitle,
      kindLabels: copy.kindLabels as Record<RequestCardKind, string>,
      reference: copy.reference,
      created: copy.created,
      disclaimer: draft.kind === 'purchase'
        ? copy.purchaseDisclaimer
        : draft.kind === 'customization'
          ? copy.customizationDisclaimer
          : copy.sourcingDisclaimer,
      imageUnavailable: copy.imageUnavailable,
      greeting: copy.greeting,
      vehicle: copy.vehicle,
      summary: copy.summary,
      attachManually: copy.attachManually,
    },
  }), [copy, createdAt, draft, fields, language, reference, rtl])

  const [result, setResult] = useState<{ card: RequestCardImage; url?: string; error?: string } | null>(null)
  const currentResult = result?.card === card ? result : null
  const pngUrl = currentResult?.url || ''
  const error = currentResult?.error || ''
  const generating = currentResult === null

  useEffect(() => {
    let active = true
    let nextUrl = ''
    generateRequestCardPng(card).then(blob => {
      nextUrl = URL.createObjectURL(blob)
      if (active) {
        setResult({ card, url: nextUrl })
      } else {
        URL.revokeObjectURL(nextUrl)
      }
    }).catch(() => {
      if (active) {
        setResult({ card, error: copy.generationError })
      }
    })
    return () => {
      active = false
      if (nextUrl) URL.revokeObjectURL(nextUrl)
    }
  }, [card, copy.generationError])

  const sendViaWhatsApp = () => {
    const message = buildRequestWhatsAppMessage(card)
    window.open(
      `https://wa.me/23585797775?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <main className="inner-page request-card-page" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="page-head request-card-heading">
        <button className="back" onClick={onBack}>← {copy.back}</button>
        <p className="eyebrow">{copy.kindLabels[draft.kind]}</p>
        <h1>{copy.cardTitle}</h1>
      </div>
      <p className="request-card-note">{copy.localReferenceNote}</p>
      <div className="request-card-layout">
        <section className="request-card-preview">
          <h2>{copy.preview}</h2>
          {generating && <p role="status">{copy.generating}</p>}
          {error && <p className="request-card-error" role="alert">{error}</p>}
          {pngUrl && <img className="request-card-image" src={pngUrl} alt={`${copy.cardTitle}: ${draft.vehicleName}`} />}
        </section>
        <aside className="request-card-actions">
          <h2>{copy.details}</h2>
          <p><strong>{copy.vehicle}:</strong> {draft.vehicleName}{draft.year ? ` · ${draft.year}` : ''}</p>
          <p><strong>{copy.reference}:</strong> {reference}</p>
          <label>
            {copy.additionalDetails}
            <textarea
              value={additionalDetails}
              onChange={event => setAdditionalDetails(event.target.value)}
              placeholder={copy.additionalDetailsPlaceholder}
              maxLength={400}
              rows={4}
            />
          </label>
          <p className="request-card-disclaimer">{card.copy.disclaimer}</p>
          <a
            className={`primary request-card-download ${!pngUrl ? 'is-disabled' : ''}`}
            href={pngUrl || undefined}
            download={`${reference}.png`}
            aria-disabled={!pngUrl}
            onClick={event => { if (!pngUrl) event.preventDefault() }}
          >{copy.download}</a>
          <button className="primary" type="button" disabled={!pngUrl} onClick={sendViaWhatsApp}>{copy.sendWhatsApp} <span>↗</span></button>
          <p className="request-card-manual-attach">{copy.attachManually}</p>
        </aside>
      </div>
    </main>
  )
}
