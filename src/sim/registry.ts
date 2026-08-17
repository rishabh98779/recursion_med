import type { AlgorithmDef } from './types.ts'
import { subsequenceAlgorithm } from './subsequenceSimulator.ts'
import { subsetSumAlgorithm } from './subsetSumSimulator.ts'
import { combinationSumAlgorithm } from './combinationSumSimulator.ts'
import { combinationSum2Algorithm } from './combinationSum2Simulator.ts'
import { subsetsWithDupAlgorithm } from './subsetsWithDupSimulator.ts'
import { permuteAlgorithm } from './permutationSimulator.ts'

export const ALGORITHMS: AlgorithmDef[] = [
  subsequenceAlgorithm,
  subsetSumAlgorithm,
  combinationSumAlgorithm,
  combinationSum2Algorithm,
  subsetsWithDupAlgorithm,
  permuteAlgorithm,
]

export const ALGO_BY_ID = new Map(ALGORITHMS.map((a) => [a.id, a]))

export function getAlgorithm(id: string): AlgorithmDef {
  const a = ALGO_BY_ID.get(id)
  if (!a) throw new Error(`Unknown algorithm: ${id}`)
  return a
}
