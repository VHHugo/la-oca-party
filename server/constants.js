export const BOARD_SIZE = 63;

export const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];

export const PUENTES = {
  6: 12,
  12: 6,
};

export const DADOS = {
  26: 53,
  53: 26,
};

export const POSADA = 19;
export const POZO = 31;
export const LABERINTO = 42;
export const LABERINTO_TARGET = 39;
export const CARCEL = 52;
export const MUERTE = 58;

export const MAX_ITEMS = 3;
export const ITEM_SHOP_COST = 8;

export const CHARACTERS = [
  {
    id: 'oca',
    name: 'La Oca',
    color: '#FFFDF7',
    accent: '#E76F51',
    textColor: '#1A1917',
    specialDice: [3, 3, 4, 4, 4, 4],
    tag: 'Constante',
    description: 'Avanza segura paso a paso, sin prisas ni tropiezos.',
  },
  {
    id: 'ajolote',
    name: 'El Ajolote',
    color: '#E63980',
    accent: '#FFB3D1',
    textColor: '#FFFDF7',
    specialDice: [1, 2, 3, 5, 5, 6],
    tag: 'Ágil',
    description: 'Ágil y travieso, salta con estilo desde Xochimilco.',
  },
  {
    id: 'luchador',
    name: 'El Luchador',
    color: '#1D4ED8',
    accent: '#FACC15',
    textColor: '#FFFDF7',
    specialDice: [0, 0, 5, 5, 6, 6],
    tag: 'Rudo',
    description: 'Todo o nada desde la tercera cuerda.',
  },
  {
    id: 'calavera',
    name: 'La Calavera',
    color: '#6D28D9',
    accent: '#EDE9FE',
    textColor: '#FFFDF7',
    specialDice: [0, 2, 4, 4, 6, 6],
    tag: 'Pares',
    description: 'Juega en pares y le sonríe al peligro.',
  },
  {
    id: 'xolo',
    name: 'El Xolo',
    color: '#B85D3B',
    accent: '#F5CBA7',
    textColor: '#FFFDF7',
    specialDice: [2, 2, 3, 4, 5, 5],
    tag: 'Leal',
    description: 'Compañero fiel con ritmo parejo y certero.',
  },
  {
    id: 'nopal',
    name: 'El Nopal',
    color: '#2D6A4F',
    accent: '#95D5B2',
    textColor: '#FFFDF7',
    specialDice: [1, 3, 3, 4, 5, 5],
    tag: 'Firme',
    description: 'Espinoso y firme, difícil de detener.',
  },
  {
    id: 'gallo',
    name: 'El Gallo',
    color: '#C84B31',
    accent: '#F4A261',
    textColor: '#FFFDF7',
    specialDice: [1, 1, 2, 6, 6, 6],
    tag: 'Valiente',
    description: 'Arriesga en grande para cantar victoria.',
  },
  {
    id: 'jaguar',
    name: 'El Jaguar',
    color: '#E9B44C',
    accent: '#3B2F1D',
    textColor: '#1A1917',
    specialDice: [0, 1, 4, 5, 5, 6],
    tag: 'Veloz',
    description: 'Sigiloso al acecho, veloz en la recta final.',
  },
];

export const CHARACTER_MAP = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export const ITEMS = {
  escudo: {
    id: 'escudo',
    name: 'Escudo',
    shortDesc: 'Evita Muerte, Cárcel o Pozo',
    passive: true,
  },
  dado_doble: {
    id: 'dado_doble',
    name: 'Dado Doble',
    shortDesc: 'Tira 2 dados en este turno',
    passive: false,
  },
  dado_trucado: {
    id: 'dado_trucado',
    name: 'Dado Trucado',
    shortDesc: 'Elige un número del 1 al 6',
    passive: false,
  },
  trampa: {
    id: 'trampa',
    name: 'Trampa',
    shortDesc: 'El líder retrocede 3 casillas',
    passive: false,
  },
};

export const ITEM_IDS = Object.keys(ITEMS);

export const MINIGAMES = [
  {
    id: 'duelo_oeste',
    name: 'Duelo del Oeste',
    category: 'Reflejos',
    durationMs: 16000,
    instructions: 'Espera la señal "¡YA!" y toca primero. ¡Tocar antes penaliza!',
  },
  {
    id: 'simon_bandera',
    name: 'Simón Bandera',
    category: 'Fintas',
    durationMs: 20000,
    instructions: 'Toca Rojo o Azul solo cuando sea orden real. ¡Ignora las fintas!',
  },
  {
    id: 'salta_cuerda',
    name: 'Salta la Cuerda',
    category: 'Ritmo',
    durationMs: 20000,
    instructions: 'Toca la pantalla justo cuando la cuerda pase abajo para saltar.',
  },
  {
    id: 'infla_pinata',
    name: 'Infla la Piñata',
    category: 'Mash',
    durationMs: 15000,
    instructions: '¡Toca lo más rápido posible para reventar tu piñata primero!',
  },
  {
    id: 'lluvia_nopales',
    name: 'Lluvia de Nopales',
    category: 'Supervivencia',
    durationMs: 20000,
    instructions: 'Arrastra tu ficha de lado a lado para esquivar los nopales que caen.',
  },
  {
    id: 'corta_figura',
    name: 'Corta la Figura',
    category: 'Precisión',
    durationMs: 15000,
    instructions: 'Traza con el dedo el contorno de la figura con la mayor precisión.',
  },
  {
    id: 'bumper_arena',
    name: 'Bumper Arena',
    category: 'Empuje',
    durationMs: 22000,
    instructions: 'Desliza tu ficha para empujar a los rivales fuera del círculo.',
  },
  {
    id: 'memoria_loteria',
    name: 'Memoria de Lotería',
    category: 'Memoria',
    durationMs: 22000,
    instructions: 'Memoriza y repite la secuencia creciente de las 4 cartas.',
  },
  {
    id: 'atrapa_oca',
    name: 'Atrapa la Oca',
    category: 'Puntería',
    durationMs: 18000,
    instructions: 'Toca las ocas (+10) en la cuadrícula 3x3 y evita las calaveras (-15).',
  },
  {
    id: 'cuenta_exacta',
    name: 'Cuenta Exacta',
    category: 'Cálculo',
    durationMs: 18000,
    instructions: 'Cuenta exactamente cuántas ocas aparecieron en pantalla.',
  },
];

export const MINIGAME_MAP = Object.fromEntries(MINIGAMES.map((m) => [m.id, m]));

export const BOT_NAMES = ['Don Chucho', 'Doña Lupe', 'El Compa', 'La Güera', 'Pancho', 'Tita'];
