import { describe, expect, it } from 'vitest'
import {
  buildRequestWhatsAppMessage,
  createLocalRequestReference,
  type RequestCardImage,
} from './request-card'

const cardCopy: RequestCardImage['copy'] = {
  brandLine: 'Premium automotive destination',
  cardTitle: 'Vehicle request card',
  kindLabels: {
    sourcing: 'Vehicle sourcing inquiry',
    purchase: 'Purchase inquiry',
    customization: 'Customization inquiry',
  },
  reference: 'Local reference',
  created: 'Created',
  disclaimer: 'Inquiry only',
  imageUnavailable: 'Image unavailable',
  greeting: 'Hello MOTORVERSE',
  vehicle: 'Vehicle',
  summary: 'Request summary',
  attachManually: 'Attach the PNG manually before sending.',
}

describe('MOTORVERSE request card', () => {
  it('creates a local reference with a date and unique-looking suffix', () => {
    const reference = createLocalRequestReference(new Date(2026, 11, 1))
    expect(reference).toMatch(/^MV-261201-[A-F0-9]{8}$/)
  })

  it('builds a contextual WhatsApp message with the actual year, reference and selected options', () => {
    const card: Pick<RequestCardImage, 'kind' | 'vehicleName' | 'year' | 'reference' | 'fields' | 'copy'> = {
      kind: 'customization',
      vehicleName: 'Toyota Land Cruiser',
      year: 2025,
      reference: 'MV-261201-A1B2C3D4',
      fields: [
        { label: 'Exterior', value: 'Gold' },
        { label: 'Wheels', value: 'Sport 20' },
      ],
      copy: cardCopy,
    }

    expect(buildRequestWhatsAppMessage(card)).toBe([
      'Hello MOTORVERSE',
      'Customization inquiry: Toyota Land Cruiser (2025)',
      'Local reference: MV-261201-A1B2C3D4',
      'Request summary: Exterior: Gold · Wheels: Sport 20',
      'Attach the PNG manually before sending.',
    ].join('\n'))
  })

  it('keeps the message valid when no model year or optional fields are available', () => {
    const card: Pick<RequestCardImage, 'kind' | 'vehicleName' | 'year' | 'reference' | 'fields' | 'copy'> = {
      kind: 'sourcing',
      vehicleName: 'Toyota Hilux',
      reference: 'MV-261201-11223344',
      fields: [],
      copy: cardCopy,
    }

    expect(buildRequestWhatsAppMessage(card)).toBe([
      'Hello MOTORVERSE',
      'Vehicle sourcing inquiry: Toyota Hilux',
      'Local reference: MV-261201-11223344',
      'Attach the PNG manually before sending.',
    ].join('\n'))
  })
})
