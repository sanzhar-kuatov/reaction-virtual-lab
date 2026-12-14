import type { ComponentType } from 'react';
import type { SimProps } from '@/sim/types';
import type { ExperimentId } from './types';
import { E01Sim } from '@/sim/scenes/E01Sim';
import { E02Sim } from '@/sim/scenes/E02Sim';
import { E03Sim } from '@/sim/scenes/E03Sim';
import { E04Sim } from '@/sim/scenes/E04Sim';
import { E05Sim } from '@/sim/scenes/E05Sim';
import { E06Sim } from '@/sim/scenes/E06Sim';
import { E07Sim } from '@/sim/scenes/E07Sim';
import { E08Sim } from '@/sim/scenes/E08Sim';
import { E09Sim } from '@/sim/scenes/E09Sim';
import { E10Sim } from '@/sim/scenes/E10Sim';
import { E11Sim } from '@/sim/scenes/E11Sim';
import { E12Sim } from '@/sim/scenes/E12Sim';

/** Experiment-specific simulation components. Shared workflow code only uses this map. */
export const SIMS: Record<ExperimentId, ComponentType<SimProps>> = {
  e01: E01Sim,
  e02: E02Sim,
  e03: E03Sim,
  e04: E04Sim,
  e05: E05Sim,
  e06: E06Sim,
  e07: E07Sim,
  e08: E08Sim,
  e09: E09Sim,
  e10: E10Sim,
  e11: E11Sim,
  e12: E12Sim,
};
