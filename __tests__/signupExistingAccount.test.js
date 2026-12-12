jest.mock('axios', () => ({
  post: jest.fn(),
}));

jest.mock('react-native-toast-message', () => ({
  show: jest.fn(),
}));

import axios from 'axios';
import Toast from 'react-native-toast-message';
import { checkCompanySignupEmail, handleResendVerificationApi, handleSignupApi, verifyCompanySignupOtp } from '../src/features/auth/api/signupApi';
import { setPasswordApi } from '../src/features/auth/api/orderApi';
import { API_BASE_URL } from '../src/config/api';

const signupDetails = {
  firstName: 'Alex',
  lastName: 'Taylor',
  email: 'alex@example.com',
  phone: '1234567890',
  companyName: 'Example LLC',
};

describe('existing account signup response', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('identifies an active email account from a 409 response without showing a signup error', async () => {
    axios.post.mockRejectedValue({
      response: {
        status: 409,
        data: { message: 'This email already has an active account. Please log in instead.' },
      },
    });

    const result = await handleSignupApi(signupDetails);

    expect(result.isSuccess).toBe(false);
    expect(result.accountExists).toBe(true);
    expect(Toast.show).not.toHaveBeenCalled();
  });

  it('does not classify a logged-in company creation conflict as an existing-account login request', async () => {
    axios.post.mockRejectedValue({
      response: {
        status: 409,
        data: { message: 'Company could not be created.' },
      },
    });

    const result = await handleSignupApi({ ...signupDetails, authToken: 'session-token' });

    expect(result.accountExists).toBe(false);
    expect(Toast.show).not.toHaveBeenCalled();
  });

  it('verifies company signup OTP using the clientId expected by the live API', async () => {
    axios.post.mockResolvedValue({
      data: { success: true, clientId: 'client-123' },
    });

    const result = await verifyCompanySignupOtp({ clientId: 'client-123', otp: '123456' });

    expect(axios.post).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/company-signup/verify-email`,
      { clientId: 'client-123', otp: '123456' },
      { timeout: 10000 },
    );
    expect(result.success).toBe(true);
  });

  it('checks email before starting a company signup', async () => {
    axios.post.mockResolvedValue({
      data: { success: true, exists: true },
    });

    const result = await checkCompanySignupEmail(' Alex@Example.com ');

    expect(axios.post).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/company-signup/check-email`,
      { email: 'alex@example.com' },
      { timeout: 10000 },
    );
    expect(result.exists).toBe(true);
  });

  it('resends company signup OTP by clientId', async () => {
    axios.post.mockResolvedValue({
      data: { success: true, message: 'Verification code resent successfully' },
    });

    const result = await handleResendVerificationApi('alex@example.com', 'client-123');

    expect(axios.post).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/company-signup/resend-otp`,
      { clientId: 'client-123' },
      { timeout: 10000 },
    );
    expect(result.isSuccess).toBe(true);
  });

  it('sets passwords through the company signup endpoint without requiring a session token', async () => {
    axios.post.mockResolvedValue({
      data: { success: true, clientId: 'client-123' },
    });

    const result = await setPasswordApi({
      clientId: 'client-123',
      password: 'StrongPass123!',
      companySignup: true,
    });

    expect(axios.post).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/company-signup/set-password`,
      { clientId: 'client-123', password: 'StrongPass123!' },
      { headers: {}, timeout: 10000 },
    );
    expect(result.success).toBe(true);
  });
});
