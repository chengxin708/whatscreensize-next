import { expect, test } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ScreenFit } from '@/components/ScreenFit';

test('compares area, including changes of aspect ratio, and checks available width', () => {
  render(<ScreenFit lang="en" diagonal={65} />);
  expect(screen.getByText(/40% larger/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Current diagonal/), { target: { value: '65' } });
  expect(screen.getByText(/about the same/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Current aspect/), { target: { value: '4:3' } });
  expect(screen.getByText(/11% smaller/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Available width/), { target: { value: '50' } });
  expect(screen.getByText(/exceeds that width by about 6.7 inches/)).toBeTruthy();
});
