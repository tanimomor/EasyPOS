import type { Client, ClientType, Named } from './types';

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

export const ROADS: Named[] = [
  'Riko', 'SMC', 'Tibeet', 'Dani', 'Barguna Sadar', 'Ayla', 'Elephant Road', 'Chhagalnaiya Thana Para', 'Chhagalnaya Collage Road',
  'Chhagalnaiya Zero Points', 'Trunk Road', 'Grand Trunk Road',
].map((name, i) => ({ id: `road${i + 1}`, name }));

type Row = [id: string, name: string, address: string, mobile: string, opening: number, entry: string, extra?: Partial<Client>];

const blank = (): Omit<Client, 'id' | 'name' | 'address' | 'mobile' | 'opening' | 'entry'> => ({
  type: 'Customer',
  category: 'Retail',
  creditLimit: 0,
  district: '',
  thana: '',
  marketer: '',
  roadId: '',
  note: '',
  active: true,
  bank: '',
  contactPerson: '',
  birthDate: '',
});

/** The first ten rows are the ones in the Client List design; the rest are made up to fill the pages. */
const ROWS: Row[] = [
  ['C-202612.188.1058', 'সবুজ', 'চককীর্তি', '', 0, 'Amzad.5'],
  ['C-202612.187.1058.12', 'সবুজ আলী', 'চককীর্তি', '01753386678', 0, 'Amzad.5'],
  ['C-202612.186.18.12', 'Mijanur Rahman', '', '01889236511', 500, 'Demo'],
  ['C-202611.185.18', 'Md Rakib', 'মেহেদী হাসান রাকিব', '', 0, 'Demo'],
  ['C-202611.184.18', 'Md Rakib', '', '', 0, 'Demo'],
  ['C-202610.183.1058', 'Amin', 'Dk', '01717063191', 0, 'Amzad.5'],
  ['C-202610.182.1058', 'আজিজ', 'অসোকতলা', '8801642736723', 0, 'Amzad.5'],
  ['C-202610.181.1058', 'Kasem', 'Dhaka', '01829352555', 0, 'Amzad.5', { district: 'Dhaka' }],
  ['C-202610.180.1058', 'Emon', 'Fdb mgdx', '5432100150', 0, 'Amzad.5'],
  ['C-202610.179.1058', 'Sakib', 'Tajpur', '01665426882', 0, 'Amzad.5', { district: 'Dhaka', thana: 'Tajpur' }],
  ['C-202610.178.1058', 'Jawad Bin Amzad (1248)', 'Feni', '01816025846', 0, 'Amzad', { district: 'Feni', thana: 'Feni Sadar', creditLimit: 5000 }],
  ['C-202610.177.1058', 'Asif', 'Feni, Chittagong, Bangladesh', '01888489328', 0, 'Amzad', { district: 'Feni', thana: 'Chhagalnaiya', creditLimit: 2000 }],
  ['C-202610.176.1058', 'Rahim Store', 'Mirpur 10', '01711000111', 1200, 'Demo', { district: 'Dhaka', thana: 'Mirpur', category: 'Wholesale', creditLimit: 20000, roadId: 'road7' }],
  ['C-202610.175.1058', 'Karim Traders', 'Gulshan 1', '01811222333', 0, 'Demo', { district: 'Dhaka', thana: 'Gulshan', category: 'Wholesale', creditLimit: 30000 }],
  ['C-202610.174.1058', 'Nila Boutique', 'Dhanmondi 27', '01911555666', 0, 'Amzad', { district: 'Dhaka', thana: 'Dhanmondi' }],
  ['C-202610.173.1058', 'Salma Khatun', 'Uttara Sector 4', '01511777888', 250, 'Demo', { district: 'Dhaka', thana: 'Uttara' }],
  ['C-202610.172.1058', 'Walton Distribution', 'Gazipur', '01700111222', 0, 'Demo', { type: 'Supplier', category: '', district: 'Gazipur', thana: 'Tongi', contactPerson: 'Mr. Hasan' }],
  ['C-202610.171.1058', 'Anker Bangladesh', 'Dhaka', '01700222333', 0, 'Demo', { type: 'Supplier', category: '', district: 'Dhaka', thana: 'Gulshan', contactPerson: 'Ms. Rima' }],
  ['C-202610.170.1058', 'Star Traders', 'Chattogram', '01700333444', 0, 'Amzad', { type: 'Supplier', category: '', district: 'Chattogram', thana: 'Kotwali' }],
  ['C-202610.169.1058', 'Hikvision BD', 'Dhaka', '01700444555', 0, 'Demo', { type: 'Supplier', category: '', district: 'Dhaka', thana: 'Mirpur' }],
  ['C-202610.168.1058', 'Cosmetics Hub', 'Dhaka', '01700555666', 0, 'Demo', { type: 'Supplier', category: '', district: 'Dhaka', thana: 'Dhanmondi' }],
  ['C-202610.167.1058', 'Moni Enterprise', 'Khulna', '01600111222', 0, 'Demo', { type: 'Both', category: 'Wholesale', district: 'Khulna', thana: 'Sonadanga', creditLimit: 15000 }],
  ['C-202609.166.1058', 'Tania Akter', 'Barguna Sadar', '01600222333', 0, 'Amzad', { district: 'Barguna', thana: 'Barguna Sadar' }],
  ['C-202609.165.1058', 'Hasan Mia', 'Amtali', '01600333444', 0, 'Amzad', { district: 'Barguna', thana: 'Amtali' }],
];

export const CLIENTS: Client[] = ROWS.map(([id, name, address, mobile, opening, entry, extra]) => ({ ...blank(), id, name, address, mobile, opening, entry, ...extra }));

/** The first client number that a new client gets. */
export const FIRST_NEW_CLIENT_NUMBER = 189;
export const FIRST_NEW_CARD_NUMBER = 10;
