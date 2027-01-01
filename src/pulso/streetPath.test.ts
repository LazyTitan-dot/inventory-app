import { describe, expect, it } from 'vitest';
import { streetPath } from './streetPath';

const point = (x: number, z: number): [number, number] => [x / 800, z / 800];

describe('Pulso local street geometry', () => {
  it('follows a crossing between two unbroken streets and keeps both pin locations', () => {
    const roads = [[[0, 0, 240, 0], [120, -50, 120, 150]]];
    const path = [point(5, 6), point(5, 0), point(120, 0), point(120, 140), point(130, 140)];
    expect(streetPath(roads, point(5, 6), point(130, 140))).toEqual(path);
    expect(streetPath(roads, point(130, 140), point(5, 6))).toEqual(path.toReversed());
  });

  it('snaps onto the middle of a street without overshooting either pin', () => {
    const roads = [[[200, 0, 0, 0]]];
    expect(streetPath(roads, point(170, 0), point(10, 0))).toEqual([point(170, 0), point(10, 0)]);
  });

  it('selects the shorter connected route on undirected geometry', () => {
    const roads = [[[0, 0, 0, 120, 200, 120, 200, 0], [200, 0, 100, -40, 0, 0]]];
    expect(streetPath(roads, point(0, 0), point(200, 0))).toEqual([point(0, 0), point(100, -40), point(200, 0)]);
  });

  it('does not bridge disconnected lines or invent an exit at a flyover', () => {
    const local = [[0, 0, 100, 0]];
    expect(streetPath([local, [[0, 40, 100, 40]]], point(0, 0), point(90, 40))).toEqual([]);
    expect(streetPath([local, [], [], [], [[50, -90, 50, 90]]], point(0, 0), point(50, 90))).toEqual([]);
  });

  it('omits lines for distant, coincident or invalid pins and empty street data', () => {
    const roads = [[[0, 0, 0, 0, 120, 0]]];
    for (const target of [point(0, 0), point(25, 200), point(NaN, 0)]) {
      expect(streetPath(roads, point(0, 0), target)).toEqual([]);
    }
    expect(streetPath([], point(0, 0), point(40, 0))).toEqual([]);
  });
});
