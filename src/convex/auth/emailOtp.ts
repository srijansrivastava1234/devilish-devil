// Mock Email OTP Configuration Boilerplate
export const emailOtpConfig = {
  sendVerificationCode: async (email: string, code: string) => {
    console.log(`Sending verification code ${code} to ${email}`);
    // Simulate sending email verification code
  }
};
