interface SchoolTheme {
  primary: string;
  brand: string;
  sidebarInk: string;
  logo: string;
  logoBackground: string;
  logoName: string;
}

export const GROUP_THEME: SchoolTheme = {
  primary: '#002852',
  brand: '#002852',
  sidebarInk: '#ffffff',
  logo: '/images/logos/group-logo-4.svg',
  logoBackground: '#ffffff',
  logoName: 'Braeburn Group',
};

const SCHOOL_THEMES: Readonly<Partial<Record<string, SchoolTheme>>> = {
  bgr: {
    ...GROUP_THEME,
    primary: '#005ca9',
    brand: '#005ca9',
    logo: '/images/logos/bgr/bgr2.svg',
    logoName: 'Braeburn School',
  },
  bge: {
    primary: '#fbbb16',
    brand: '#755400',
    sidebarInk: '#002852',
    logo: '/images/logos/bge/bge-logo.png',
    logoBackground: '#002852',
    logoName: 'Braeburn Garden Estate',
  },
};

export function schoolTheme(code: string): SchoolTheme | undefined {
  return Object.hasOwn(SCHOOL_THEMES, code) ? SCHOOL_THEMES[code] : undefined;
}
