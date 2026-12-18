import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthPage } from '../pages/AuthPage.jsx';

const mockLogin = vi.fn();
const mockRegister = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    login: mockLogin,
    register: mockRegister,
    logout: vi.fn(),
  }),
}));

describe('AuthPage', () => {
  it('validates invalid email on blur and toggles password visibility accessibly', async () => {
    const user = userEvent.setup();
    render(<AuthPage />);

    const emailInput = screen.getByLabelText(/email address/i);
    await user.type(emailInput, 'not-an-email');
    await user.tab();

    expect(screen.getByText(/enter a valid work or personal email address/i)).toBeInTheDocument();
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');

    const pwInput = screen.getByLabelText(/^password/i);
    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    expect(pwInput).toHaveAttribute('type', 'password');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleBtn);
    expect(pwInput).toHaveAttribute('type', 'text');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches to Create account tab and calls register with selected role', async () => {
    const user = userEvent.setup();
    mockRegister.mockResolvedValueOnce({ id: 'u1', name: 'Annasha Das' });

    render(<AuthPage />);
    await user.click(screen.getByRole('tab', { name: /create account/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Annasha Das');
    await user.type(screen.getByLabelText(/email address/i), 'annasha@devflow.dev');
    await user.type(screen.getByLabelText(/^password/i), 'StrongPass123!');
    await user.click(screen.getByLabelText(/tech lead/i));

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(mockRegister).toHaveBeenCalledWith({
      name: 'Annasha Das',
      email: 'annasha@devflow.dev',
      password: 'StrongPass123!',
      role: 'tech_lead',
    });
  });
});
