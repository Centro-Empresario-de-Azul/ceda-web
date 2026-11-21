import { describe, expect, it } from 'vitest';
import { coverTransitionName, coverTransitionStyle } from './cover-transition';

describe('coverTransitionName', () => {
  it('is a valid custom ident unique to each issue', () => {
    expect(coverTransitionName(320)).toBe('issue-cover-320');
    expect(coverTransitionName(320)).not.toBe(coverTransitionName(319));
    expect(coverTransitionName(320)).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('pairs the name with the shared class the CSS times the morph by', () => {
    expect(coverTransitionStyle(320)).toBe(
      'view-transition-name: issue-cover-320; view-transition-class: issue-cover',
    );
  });
});
