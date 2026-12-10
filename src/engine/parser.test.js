import { describe, it, expect } from 'vitest';
import { compileFunction } from './parser';

describe('compileFunction', () => {
  it('boş denklem y = 0 düz çizgi olur', () => {
    const { fn, error } = compileFunction('');
    expect(error).toBeNull();
    expect(fn(5)).toBe(0);
  });

  it('örtük çarpmayı destekler (2x, 2(x+1))', () => {
    expect(compileFunction('2x').fn(3)).toBe(6);
    expect(compileFunction('2(x+1)').fn(3)).toBe(8);
  });

  it('-x^2 doğru hesaplanır (eski parser 0 döndürüyordu)', () => {
    expect(compileFunction('-x^2').fn(3)).toBe(-9);
  });

  it('sin, cos, sqrt, abs, pi desteklenir', () => {
    expect(compileFunction('sin(x)').fn(0)).toBe(0);
    expect(compileFunction('cos(x)').fn(0)).toBe(1);
    expect(compileFunction('sqrt(x)').fn(9)).toBe(3);
    expect(compileFunction('abs(x)').fn(-4)).toBe(4);
    expect(compileFunction('pi').fn(0)).toBeCloseTo(Math.PI);
  });

  it('büyük harf de kabul edilir', () => {
    expect(compileFunction('2X').fn(2)).toBe(4);
  });

  it('tanımsız noktada NaN döner (zemin yok)', () => {
    expect(compileFunction('sqrt(x)').fn(-1)).toBeNaN();
    expect(compileFunction('1/x').fn(0)).toBeNaN();
  });

  it('geçersiz denklemde hata mesajı verir ve y = 0 kullanır', () => {
    for (const bad of ['2x +', 'y + 1', 'foo(x)']) {
      const { fn, error } = compileFunction(bad);
      expect(error, bad).toBeTypeOf('string');
      expect(fn(3)).toBe(0);
    }
  });

  it('JavaScript kodu çalıştırmaz', () => {
    globalThis.__hacked = false;
    for (const evil of [
      'globalThis.__hacked = true',
      'x.constructor.constructor("globalThis.__hacked = true")()',
      'import({}, {})',
      'alert(1)',
    ]) {
      const { error } = compileFunction(evil);
      expect(error, evil).toBeTypeOf('string');
    }
    expect(globalThis.__hacked).toBe(false);
  });
});
