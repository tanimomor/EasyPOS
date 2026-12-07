/** Time comes from here, so a test can say what time it is. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

/** The shop's calendar day, "YYYY-MM-DD". Shops are in Bangladesh, so the day follows Dhaka time, not UTC. */
export const shopDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
