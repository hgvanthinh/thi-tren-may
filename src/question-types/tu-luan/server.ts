import type { DangCauServer } from '../_contract/types';
import { shared, publicSchema, type Pub, type Ans } from './shared';

const sourceSchema = publicSchema;
type Src = Pub;

export const server: DangCauServer<Src, Pub, Record<string, never>, Ans> = {
  ...shared,
  sourceSchema,
  split: (src) => ({ pub: { de: src.de, noi_lam: src.noi_lam }, key: {} }),
  grade: () => ({ tiLe: 0 }),
};
