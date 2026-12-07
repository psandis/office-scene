import { describe, expect, it } from "vitest";
import surroundings from "../../src/building/config/surroundings.json";
import { carsOut, clockJumped, trafficDensity } from "../../src/building/trafficDensity";

describe("the traffic of the street", () => {
  it("has a value for every hour between 0 and 1", () => {
    expect(surroundings.traffic.density).toHaveLength(24);
    for (const value of surroundings.traffic.density) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });

  it("is quiet at night and busy when people go to work and come home", () => {
    expect(trafficDensity(3)).toBeLessThan(0.1);
    expect(trafficDensity(8)).toBeGreaterThan(0.8);
    expect(trafficDensity(17)).toBeGreaterThan(0.8);
    expect(trafficDensity(13)).toBeLessThan(trafficDensity(8));
    expect(trafficDensity(23.99)).toBeCloseTo(trafficDensity(0), 1);
  });

  it("sends out more cars when it is busy and few at night", () => {
    const most = surroundings.traffic.cars;
    expect(carsOut(8, most)).toBeGreaterThanOrEqual(8);
    expect(carsOut(3, most)).toBeLessThanOrEqual(1);
    expect(carsOut(12, most)).toBeGreaterThan(carsOut(3, most));
  });
});

describe("a moved clock", () => {
  const limit = surroundings.traffic.jumpHours;
  it("is not mistaken for a clock that runs, at any speed it can run", () => {
    // 300x for a long frame: a tenth of a second is half a minute of the world.
    expect(clockJumped(8, 8 + (0.1 * 300) / 3600, limit)).toBe(false);
    expect(clockJumped(8, 8, limit)).toBe(false);
    expect(clockJumped(23.999, 0.001, limit)).toBe(false);
  });
  it("is noticed when it is moved by hand, forward or back, across midnight too", () => {
    expect(clockJumped(8.75, 7.58, limit)).toBe(true);
    expect(clockJumped(7.58, 15.27, limit)).toBe(true);
    expect(clockJumped(23.9, 3, limit)).toBe(true);
  });
});
