/**
 * Public event calendars that drive real-calendar life in the bay scenes.
 *
 * HOW TO UPDATE: add dates as 'YYYY-MM-DD' (America/Chicago local date) copied
 * from the official published schedules:
 *  - WWTR_RACE_DAYS: race days at World Wide Technology Raceway (wwtraceway.com/events).
 * Only add verified dates. An empty list means the racetrack stays quiet.
 * Cardinals home games are not listed here: they come live from the MLB feed (src/services/cardinalsSchedule.ts).
 */
export const WWTR_RACE_DAYS: readonly string[] = [];
