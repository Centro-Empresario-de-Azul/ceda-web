import { describe, expect, it } from 'vitest';
import { PREVIEW_WIDTH, previewSize } from './link-preview';

describe('previewSize', () => {
  it('keeps the source proportions at the preview width', () => {
    expect(previewSize({ width: 735, height: 1103 })).toEqual({
      width: PREVIEW_WIDTH,
      height: 900,
    });
  });

  it('rounds to whole pixels', () => {
    expect(previewSize({ width: 577, height: 1027 })).toEqual({ width: 600, height: 1068 });
  });
});
