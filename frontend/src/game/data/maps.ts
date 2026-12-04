export const maps = {
  'san-nha': { label: 'Sân nhà ngoại', tileSize: 16, groundColor: 0xb7cb86 },
} as const

export type MapId = keyof typeof maps
