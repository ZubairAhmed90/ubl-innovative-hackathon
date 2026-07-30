import { theme } from '../constants/theme';

export type Bank = {
  id: string;
  name: string;
  subtitle: string;
  initials: string;
  color: string;
};

export const banks: Bank[] = [
  {
    id: 'ubl',
    name: 'UBL Bank',
    subtitle: 'United Bank Limited',
    initials: 'UBL',
    color: theme.colors.navy,
  },
  {
    id: 'hbl',
    name: 'HBL',
    subtitle: 'Habib Bank Limited',
    initials: 'HBL',
    color: theme.colors.blue,
  },
  {
    id: 'meezan',
    name: 'Meezan Bank',
    subtitle: 'Islamic Banking',
    initials: 'MZN',
    color: theme.colors.teal,
  },
  {
    id: 'askari',
    name: 'Askari Bank',
    subtitle: 'Army Welfare Trust',
    initials: 'ASK',
    color: theme.colors.gold,
  },
];
