// How busy the street is at an hour of the day, from 0 to 1: quiet at night, busy at the start and the end of the working
// day. The hours are in surroundings.json; between two hours the value is the line between them.
import surroundings from "./config/surroundings.json";

const { density } = surroundings.traffic;

export function trafficDensity(hour) {
  const h = ((hour % 24) + 24) % 24;
  const low = Math.floor(h);
  const t = h - low;
  return density[low] * (1 - t) + density[(low + 1) % 24] * t;
}

// How many of the cars of the street are out at this hour.
export const carsOut = (hour, most) => Math.round(trafficDensity(hour) * most);
