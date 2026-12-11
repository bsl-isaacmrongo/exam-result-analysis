interface SchoolTheme {
  primary: string;
  brand: string;
  sidebarInk: string;
  sidebarBackground: string;
  logo: string;
  logoBackground: string;
  logoName: string;
  sectionColours?: Readonly<Record<string, string>>;
}

export const GROUP_THEME: SchoolTheme = {
  primary: '#002852',
  brand: '#002852',
  sidebarInk: '#ffffff',
  sidebarBackground: 'images/bg-sidebar.jpg',
  logo: 'images/logos/group-logo-4.svg',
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
    logoName: 'Braeburn School',
  },
  bge: {
    ...GROUP_THEME,
    primary: '#fbbb16',
    brand: '#755400',
    sidebarInk: '#002852',
    logo: 'images/logos/bge/bge-logo.png',
    sidebarBackground: 'images/logos/bge/bge-sidebar.webp',
    logoBackground: '#002852',
    logoName: 'Braeburn Garden Estate',
  },
  bmis: {
    ...GROUP_THEME,
    logo: 'images/logos/bmis/bmis1.svg',
    primary: '#39acda',
    brand: '#277796',
    sidebarInk: '#002852',
  },
  bnis: {
    ...GROUP_THEME,
    primary: '#95c11f',
    brand: '#5c7813',
    sidebarInk: '#002852',
  },
  bkis: {
    ...GROUP_THEME,
    primary: '#e30613',
    brand: '#e30613',
  },
  bisa: {
    ...GROUP_THEME,
    primary: '#ef7d00',
    brand: '#aa5900',
    sidebarInk: '#002852',
  },
  bdis: {
    ...GROUP_THEME,
    primary: '#55c9ef',
    brand: '#32778d',
    sidebarInk: '#002852',
  },
  blv: {
    ...GROUP_THEME,
    primary: '#0099bc',
    logo: 'images/logos/blv/blv-logo.svg',
    logoBackground: '#ffffff',
    sidebarBackground: 'images/logos/blv/blv-sidebar.webp',
    brand: '#007995',
    sidebarInk: '#001529',
  },
  bth: {
    ...GROUP_THEME,
    primary: '#04a64b',
    brand: '#03803a',
    sidebarInk: '#001529',
  },
  hil: {
    ...GROUP_THEME,
    primary: HIL_SECTION_COLOURS.primary1,
    brand: HIL_SECTION_COLOURS.primary1,
    sectionColours: HIL_SECTION_COLOURS,
  },
};

export function schoolTheme(code: string): SchoolTheme | undefined {
  return Object.hasOwn(SCHOOL_THEMES, code) ? SCHOOL_THEMES[code] : undefined;
}
