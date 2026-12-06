import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createBrandedVehicleFallback, demoVehicles } from './catalog'
import { vehiclePhotos } from './vehicle-photos'

describe('MOTORVERSE demo catalog', () => {
  it('contains at least 60 distinct demonstration vehicle models', () => {
    expect(demoVehicles.length).toBeGreaterThanOrEqual(60)
    expect(new Set(demoVehicles.map(v => `${v.brand}-${v.model}-${v.year}`)).size).toBe(demoVehicles.length)
  })

  it('contains only Chadian-market listings in the local catalog', () => {
    expect(demoVehicles.every(v => v.listingType === 'CHAD')).toBe(true)
    expect(demoVehicles.every(v => v.country === 'TD')).toBe(true)
  })

  it('uses only demo and unverified local availability by default', () => {
    expect(demoVehicles.every(v => v.demo)).toBe(true)
    expect(demoVehicles.filter(v => v.listingType === 'CHAD').every(v => !v.verified)).toBe(true)
  })

  it('uses a local availability classification for every listing', () => {
    expect(demoVehicles.every(v => v.availability === 'DEMONSTRATION_CATALOG')).toBe(true)
  })

  it('does not publish fabricated public prices or inventory quantities', () => {
    expect(demoVehicles.every(v => v.price === 0)).toBe(true)
    expect(demoVehicles.every(v => v.inventory === 0)).toBe(true)
  })

  it('includes the seven mandatory Toyota families without duplicate records', () => {
    const required = ['Corolla','Camry','Veloz','Urban Cruiser','RAV4','Land Cruiser','Land Cruiser Prado']
    for (const model of required) {
      expect(demoVehicles.some(v => v.brand === 'Toyota' && v.model === model)).toBe(true)
    }
    expect(new Set(demoVehicles.map(v => `${v.brand}-${v.model}-${v.year}`)).size).toBe(demoVehicles.length)
  })

  it('does not publish unverified 2026 or 2027 Toyota model-year entries', () => {
    const toyota = demoVehicles.filter(v => v.brand === 'Toyota')
    expect(toyota.filter(v => v.modelYearVerification === 'AWAITING_VERIFICATION' && v.year >= 2026).length).toBe(0)
  })

  it('uses distinct licensed local photographs and a labeled non-vehicle fallback', () => {
    const mappedPhotos = Object.values(vehiclePhotos)
    expect(mappedPhotos).toHaveLength(16)
    expect(new Set(mappedPhotos.map(photo => photo.image)).size).toBe(mappedPhotos.length)

    for (const photo of mappedPhotos) {
      expect(existsSync(resolve(process.cwd(), 'public', photo.image.slice(1)))).toBe(true)
      expect(photo.source).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      expect(photo.license).toMatch(/^(CC BY-SA |CC BY |CC0)/)
      expect(photo.author).not.toBe('')
    }

    for (const vehicle of demoVehicles) {
      const photo = vehiclePhotos[vehicle.id]
      expect(vehicle.image).toBe(photo?.image || createBrandedVehicleFallback(vehicle.brand, vehicle.model, vehicle.year))
      expect(vehicle.images).toEqual([vehicle.image])
      expect(vehicle.modelUrl).toBeNull()
    }

    const fallback = decodeURIComponent(createBrandedVehicleFallback('Test', 'Model', 2025))
    expect(fallback).toContain('VEHICLE PHOTO UNAVAILABLE')
    expect(fallback).not.toContain('<path d="M300 625')
  })
})
