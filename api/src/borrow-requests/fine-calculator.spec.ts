import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const dueDate = new Date('2026-01-15T12:00:00.000Z');

  it('returns no fine for an on-time return', () => {
    expect(calculateFine(dueDate, dueDate, 1.5)).toBe(0);
  });

  it('charges for each late day and rounds to cents', () => {
    const returnDate = new Date('2026-01-18T12:00:00.000Z');
    expect(calculateFine(dueDate, returnDate, 1.5)).toBe(4.5);
  });
});