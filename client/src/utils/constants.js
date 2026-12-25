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
    color: '#2A9D8F',
  },
  dado_doble: {
    id: 'dado_doble',
    name: 'Dado Doble',
    shortDesc: 'Tira 2 dados',
    passive: false,
    color: '#E9B44C',
  },
  dado_trucado: {
    id: 'dado_trucado',
    name: 'Dado Trucado',
    shortDesc: 'Elige 1–6',
    passive: false,
    color: '#2D6A4F',
  },
  trampa: {
    id: 'trampa',
    name: 'Trampa',
    shortDesc: 'Líder −3 casillas',
    passive: false,
    color: '#C84B31',
  },
};

export function getSquareType(num) {
  if (num === BOARD_SIZE) return 'meta';
  if (num === 1) return 'salida';
  if (OCAS.includes(num)) return 'oca';
  if (PUENTES[num] !== undefined) return 'puente';
  if (DADOS[num] !== undefined) return 'dados';
  if (num === POSADA) return 'posada';
  if (num === POZO) return 'pozo';
  if (num === LABERINTO) return 'laberinto';
  if (num === CARCEL) return 'carcel';
  if (num === MUERTE) return 'muerte';
  return 'normal';
}

export const SQUARE_LABELS = {
  salida: 'SALIDA',
  meta: 'META',
  oca: 'OCA',
  puente: 'PUENTE',
  dados: 'DADOS',
  posada: 'POSADA',
  pozo: 'POZO',
  laberinto: 'LAB.',
  carcel: 'CÁRCEL',
  muerte: 'MUERTE',
};
