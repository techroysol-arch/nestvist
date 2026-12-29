// Public account allowances and credit prices. Rebuild after changes.
export const CURRENCY = "USD";
export const FREE_CREDITS = 2; // given once to each registered account
// price is in cents. Changing a pack does not affect payments already started.
export const PACKS = [
  { id: "starter", credits: 5, price: 300 },
  { id: "plus", credits: 15, price: 800 },
  { id: "pro", credits: 40, price: 1800 },
];

export const FREE_MATCHES = 10;
export const EXTRA_MATCHES = 5;
export const FREE_APPLICATIONS = 3;
