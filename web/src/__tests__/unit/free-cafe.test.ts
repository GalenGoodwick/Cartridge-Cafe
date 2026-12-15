import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

// THE FREE CAFE (Galen, Dec 14: "make the site totally free and open") — one
// switch opens every paid seat; CAFE_PAID=1 restores the paywalls. The IP
// shield is privacy, never a paywall: it reads ever-held either way.

const slots = new Map<string, unknown>()
vi.mock('@/app/api/engine/store', () => ({
  loadGameSlot: async (k: string) => slots.get(k),
  saveGameSlot: async (k: string, v: unknown) => { slots.set(k, v) },
  saveGameSlotStrict: async (k: string, v: unknown) => { slots.set(k, v) },
}))
vi.mock('@/lib/adminAuth', () => ({ isAdminUserId: async (id: string) => id === 'keeper' }))
vi.mock('@/lib/prisma', () => ({ prisma: {} }))

import { cafeIsFree, buildsFree, hasSuitePerks, hasEditingMembership, hasIpShield } from '@/lib/stripe'

const U = 'stranger'
let saved: string | undefined
beforeEach(() => { slots.clear(); saved = process.env.CAFE_PAID })
afterEach(() => { if (saved === undefined) delete process.env.CAFE_PAID; else process.env.CAFE_PAID = saved })

describe('the free cafe switch', () => {
  it('free (CAFE_PAID unset): any account builds, generates and imports — no entitlement needed', async () => {
    delete process.env.CAFE_PAID
    expect(cafeIsFree()).toBe(true)
    expect(await hasEditingMembership(U)).toBe(true)
    expect(await buildsFree(U)).toBe(true)
    expect(await hasSuitePerks(U)).toBe(true)
  })
  it('free cafe never grants the IP shield (privacy stays ever-held)', async () => {
    delete process.env.CAFE_PAID
    expect(await hasIpShield(U)).toBe(false)
  })
  it('CAFE_PAID=1: the paywalls return — strangers pay, the keeper still demos free', async () => {
    process.env.CAFE_PAID = '1'
    expect(cafeIsFree()).toBe(false)
    expect(await hasEditingMembership(U)).toBe(false)
    expect(await buildsFree(U)).toBe(false)
    expect(await hasSuitePerks(U)).toBe(false)
    expect(await buildsFree('keeper')).toBe(true)
    expect(await hasSuitePerks('keeper')).toBe(true)
  })
})
