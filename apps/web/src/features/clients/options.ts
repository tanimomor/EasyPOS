import type { ClientType } from './types';

/** The fixed choices of the Client Entry form. Marketers become a list of their own with the Employee screens. */
export const DISTRICTS = ['Dhaka', 'Chattogram', 'Barguna', 'Feni', 'Gazipur', 'Khulna'];
export const THANAS: Record<string, string[]> = {
  Dhaka: ['Mirpur', 'Gulshan', 'Dhanmondi', 'Uttara', 'Tajpur'],
  Chattogram: ['Kotwali', 'Pahartali'],
  Barguna: ['Barguna Sadar', 'Amtali', 'Patharghata'],
  Feni: ['Chhagalnaiya', 'Feni Sadar'],
  Gazipur: ['Tongi'],
  Khulna: ['Sonadanga'],
};
export const MARKETERS = ['Amzad', 'Rakib', 'Sumon'];
export const CLIENT_TYPES: ClientType[] = ['Customer', 'Supplier', 'Both'];
export const CUSTOMER_CATEGORIES = ['Retail', 'Wholesale', 'Corporate'];
