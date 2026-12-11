import { describe, expect, it } from 'vitest';
import { en } from './en';
import { ru } from './ru';
import { translateDefaultName } from './squadNames';

describe('translateDefaultName', () => {
  it('translates names the app generated', () => {
    expect(translateDefaultName('My squad', en, ru)).toBe('Мой отряд');
    expect(translateDefaultName('Squad 12', en, ru)).toBe('Отряд 12');
    expect(translateDefaultName('Отряд по ссылке', ru, en)).toBe('Shared squad');
  });

  it('keeps copy suffixes, translated', () => {
    expect(translateDefaultName('My squad (copy) (copy)', en, ru)).toBe('Мой отряд (копия) (копия)');
  });

  it('leaves names the player typed alone', () => {
    expect(translateDefaultName('Hu Tao vape', en, ru)).toBe('Hu Tao vape');
    expect(translateDefaultName('Hu Tao vape (copy)', en, ru)).toBe('Hu Tao vape (copy)');
    expect(translateDefaultName('', en, ru)).toBe('');
    expect(translateDefaultName('Squad 1a', en, ru)).toBe('Squad 1a');
  });
});
