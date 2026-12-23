// The car a page is about, so deep components (pins, sections, the bid panel) can read it.

import { createContext, useContext } from 'react';
import { FEATURED } from '../data/lots';
import type { Lot } from '../data/types';

const Ctx = createContext<Lot>(FEATURED);
export const LotProvider = Ctx.Provider;
export const useLot = () => useContext(Ctx);
export const findingIn = (l: Lot, id: string) => l.findings.find((f) => f.id === id);
