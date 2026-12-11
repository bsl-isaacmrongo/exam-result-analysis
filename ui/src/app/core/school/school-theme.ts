import { ALL_SCHOOLS } from './school.models';

interface SchoolTheme {
  primary: string;
  brand: string;
  sidebarInk: string;
  sidebarBackground: string;
  logo: string;
  shield: string;
  logoBackground: string;
  logoName: string;
  sectionColours?: Readonly<Record<string, string>>;
}

export const GROUP_THEME: SchoolTheme = {
  primary: '#002852',
  brand: '#002852',
  sidebarInk: '#ffffff',
  sidebarBackground: 'images/bg-sidebar.jpg',
  logo: 'images/logos/group/group.svg',
  shield: 'images/logos/group/group-shield.svg',
  logoBackground: '#ffffff',
  logoName: 'Braeburn Group',
};

const HIL_SECTION_COLOURS = {
  primary1: '#1a4e93',
  primary2: '#058f43',
  secondary: '#7fbc4a',
} as const;

const SCHOOL_THEMES: Readonly<Partial<Record<string, SchoolTheme>>> = {
  bgr: {
    ...GROUP_THEME,
    primary: '#005ca9',
    brand: '#005ca9',
    logo: 'images/logos/bgr/bgr2.svg',
    shield: 'images/logos/bgr/bgr-shield.svg',
    logoName: 'Braeburn School',
  },
  bge: {
    ...GROUP_THEME,
    primary: '#fbbb16',
    brand: '#755400',
    sidebarInk: '#002852',
    shield: 'images/logos/bge/bge-shield.svg',
    logo: 'images/logos/bge/logo.svg',
    sidebarBackground: 'images/logos/bge/bge-sidebar.webp',
    logoBackground: '#cea021',
    logoName: 'Braeburn Garden Estate',
  },
  bmis: {
    ...GROUP_THEME,
    logo: 'images/logos/bmis/bmis1.svg',
    shield: 'images/logos/bmis/bmis-shield.svg',
    primary: '#39acda',
    brand: '#277796',
    sidebarInk: '#002852',
  },
  bnis: {
    ...GROUP_THEME,
    primary: '#95c11f',
    brand: '#5c7813',
    sidebarInk: '#002852',
    logo: 'images/logos/bnis/bnis.svg',
    shield: 'images/logos/bnis/bnis-shield.svg',
  },
  bkis: {
    ...GROUP_THEME,
    primary: '#e30613',
    brand: '#e30613',
    logo: 'images/logos/bkis/bkis1.svg',
    shield: 'images/logos/bkis/bkis-shield.svg',
  },
  bisa: {
    ...GROUP_THEME,
    primary: '#ef7d00',
    brand: '#aa5900',
    sidebarInk: '#002852',
    logo: 'images/logos/bisa/bisa.svg',
  },
  bdis: {
    ...GROUP_THEME,
    primary: '#55c9ef',
    brand: '#32778d',
    sidebarInk: '#002852',
    logo: 'images/logos/bdis/bdis1.svg',
    shield: 'images/logos/bdis/bdis-shield.svg',
    logoBackground: '#32778d',
  },
  blv: {
    ...GROUP_THEME,
    primary: '#0099bc',
    logo: 'images/logos/blv/blv-logo.svg',
    shield: 'images/logos/blv/blv-shield.svg',
    logoBackground: '#ffffff',
    sidebarBackground: 'images/logos/blv/blv-sidebar.webp',
    brand: '#007995',
    sidebarInk: '#001529',
  },
  bth: {
    ...GROUP_THEME,
    primary: '#04a64b',
    logo: 'images/logos/bth/bth1.svg',
    shield: 'images/logos/bth/bth-shield.svg',
    brand: '#03803a',
    sidebarInk: '#001529',
  },
  hil: {
    ...GROUP_THEME,
    logo: 'images/logos/hil/hil2.png',
    shield: 'images/logos/hil/hil-shield.png',
    sidebarBackground: 'images/logos/hil/hil-sidebar.jpg',
    sidebarInk: '#ffffff',
    primary: HIL_SECTION_COLOURS.primary1,
    brand: HIL_SECTION_COLOURS.primary1,
    sectionColours: HIL_SECTION_COLOURS,
  },
};

export function schoolTheme(code: string): SchoolTheme | undefined {
  if (code === ALL_SCHOOLS) return GROUP_THEME;
  return Object.hasOwn(SCHOOL_THEMES, code) ? SCHOOL_THEMES[code] : undefined;
}
