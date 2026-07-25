import { describe, expect, it } from 'vitest';

import {
  firstSafeExternalUrl,
  getSafeExternalUrl,
  isSafeExternalUrl,
} from './utils';

describe('safe external source URLs', () => {
  it('只接受绝对 HTTP(S) 地址并规范化空白', () => {
    expect(getSafeExternalUrl(' https://example.com/source ')).toBe(
      'https://example.com/source',
    );
    expect(getSafeExternalUrl('http://example.com')).toBe(
      'http://example.com/',
    );
    expect(isSafeExternalUrl('https://openai.com/research')).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,hello',
    'file:///tmp/a',
    '/relative',
    'not a url',
    '',
  ])('拒绝危险、相对或畸形地址：%s', (value) => {
    expect(getSafeExternalUrl(value)).toBeUndefined();
  });

  it('依次跳过无效别名，返回第一个安全来源', () => {
    expect(
      firstSafeExternalUrl('', 'javascript:bad()', 'https://safe.test/a'),
    ).toBe('https://safe.test/a');
  });
});

