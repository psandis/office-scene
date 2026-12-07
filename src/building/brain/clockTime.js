// The day of the people is the day of the world's clock, in real minutes: someone who comes at 08:20 comes at 08:20 and
// sits for hours, and the building is empty at night. One second of the world is one second of the clock at 1x.
export const DAY_SECONDS = 24 * 3600;
export const secondsPerHour = 3600;
export const toSeconds = (clock) => {
  const [h, m] = clock.split(":").map(Number);
  return (h + m / 60) * secondsPerHour;
};
export const toHour = (seconds) => seconds / secondsPerHour;
