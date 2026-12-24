import { SH, type Shot } from "./shots";
import { MORE } from "./shots2";
/** every shot of the film by id */
export const SHOTS: Record<string, () => Shot> = { ...SH, ...MORE };
