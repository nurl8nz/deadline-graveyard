import { describe, expect, it } from 'vitest';
import { parseDeadline } from './AddTaskForm';

describe('parseDeadline', () => {
  it('builds a local date from numeric parts', () => {
    expect(parseDeadline('2030-05-17', '14:30')).toBe(new Date(2030, 4, 17, 14, 30).getTime());
  });

  it('rejects empty, malformed, out-of-range and overflowing parts', () => {
    expect(parseDeadline('', '10:00')).toBeNaN();
    expect(parseDeadline('2030-05-17', '')).toBeNaN();
    expect(parseDeadline('2030-13-01', '10:00')).toBeNaN();
    expect(parseDeadline('2030-02-31', '10:00')).toBeNaN();
    expect(parseDeadline('2030-05-17', '24:00')).toBeNaN();
    expect(parseDeadline('2030-05-17', '10:60')).toBeNaN();
    expect(parseDeadline('abc', '10:00')).toBeNaN();
  });
});
