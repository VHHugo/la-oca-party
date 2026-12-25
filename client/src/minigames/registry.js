import { DueloOeste } from './games/DueloOeste.jsx';
import { SimonBandera } from './games/SimonBandera.jsx';
import { SaltaCuerda } from './games/SaltaCuerda.jsx';
import { InflaPinata } from './games/InflaPinata.jsx';
import { LluviaNopales } from './games/LluviaNopales.jsx';
import { CortaFigura } from './games/CortaFigura.jsx';
import { BumperArena } from './games/BumperArena.jsx';
import { MemoriaLoteria } from './games/MemoriaLoteria.jsx';
import { AtrapaOca } from './games/AtrapaOca.jsx';
import { CuentaExacta } from './games/CuentaExacta.jsx';

/**
 * Standard minigame interface:
 *   ({ minigameState, players, localPlayerId, onProgress, onSubmit, sound })
 */
export const MINIGAME_COMPONENTS = {
  duelo_oeste: DueloOeste,
  simon_bandera: SimonBandera,
  salta_cuerda: SaltaCuerda,
  infla_pinata: InflaPinata,
  lluvia_nopales: LluviaNopales,
  corta_figura: CortaFigura,
  bumper_arena: BumperArena,
  memoria_loteria: MemoriaLoteria,
  atrapa_oca: AtrapaOca,
  cuenta_exacta: CuentaExacta,
};
