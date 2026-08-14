import type { RoleId } from '../lib/constants'
import pack from './webDemoPack.json'
import type { Scenario } from './types'

export const demoPack = pack

export const scenarios = pack.scenarios as unknown as Scenario[]

export const buildingKeys = [
  '7号楼北楼',
  '1层',
  '2层',
  '3层',
  '4层',
  '5层',
  '6层',
] as const

export type BuildingKey = (typeof buildingKeys)[number]

export function findScenario(id: string): Scenario {
  return scenarios.find((item) => item.id === id) ?? scenarios[0]
}

export function visibleScenarios(role: RoleId | null): Scenario[] {
  if (role === 'dorm-manager' || role === 'logistics-admin') return scenarios
  return scenarios.filter((item) => item.audience !== 'school')
}
