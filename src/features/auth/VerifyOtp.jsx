import { useState } from 'react';
import { useVerifyOtpMutation } from './authApiSlice';
import { useLocation, useNavigate } from 'react-router-dom';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || '';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [verifyOtp, { isLoading }] = useVerifyOtpMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');

    if (!email) {
      setError(
        'Email address not found. Please register again.'
      );
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    try {
      await verifyOtp({ email, otp }).unwrap();

      setSuccess(true);
      setOtp('');
    } catch (err) {
      setError(
        err?.data?.message ||
          'Invalid or expired OTP. Please try again.'
      );
    }
  };

  const handleOtpChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, '')
      .slice(0, 6);

    setOtp(value);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-md"
      >
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-50">
            {success ? (
              <svg
                className="h-7 w-7 text-green-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m5 12 4 4L19 6"
                />
              </svg>
            ) : (
              <svg
                className="h-7 w-7 text-green-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect
                  x="4"
                  y="10"
                  width="16"
                  height="11"
                  rx="2"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 10V7a4 4 0 0 1 8 0v3"
                />
              </svg>
            )}
          </div>

          <h2 className="text-2xl font-bold text-gray-800">
            {success ? 'Account Verified!' : 'Verify OTP'}
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            {success
              ? 'Your account has been successfully verified.'
              : 'Enter the 6-digit verification code sent to your email.'}
          </p>
        </div>

        {/* Email */}
        {!success && (
          <>
            <div className="mb-5 rounded-lg bg-gray-50 px-3 py-3 text-center">
              <p className="break-all text-sm font-semibold text-gray-700">
                {email || 'Email address unavailable'}
              </p>
            </div>

            {/* OTP Input */}
            <div className="mb-5">
              <label
                htmlFor="otp"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Verification Code
              </label>

              <input
                id="otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={handleOtpChange}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'otp-error' : undefined}
                disabled={isLoading || !email}
                className={`w-full rounded-lg border p-3 text-center text-2xl font-bold tracking-[0.5em] outline-none transition focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-100 ${
                  error
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-gray-300 focus:border-green-500 focus:ring-green-100'
                }`}
              />

              {/* Inline Error */}
              {error && (
                <div
                  id="otp-error"
                  role="alert"
                  className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <svg
                    className="mt-0.5 h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 8v4m0 4h.01"
                    />
                  </svg>

                  <p>{error}</p>
                </div>
              )}

              <p className="mt-2 text-xs text-gray-400">
                Enter all 6 digits from your email.
              </p>
            </div>

            {/* Verify Button */}
            <button
              type="submit"
              disabled={isLoading || otp.length !== 6 || !email}
              className="w-full rounded-lg bg-green-600 p-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? 'Verifying...' : 'Verify Account'}
            </button>
          </>
        )}

        {/* Success Message */}
        {success && (
          <>
            <div
              role="status"
              className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm text-green-700"
            >
              Your email has been verified successfully. You can now log in to your account.
            </div>

            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full rounded-lg bg-green-600 p-3 font-semibold text-white transition hover:bg-green-700"
            >
              Continue to Login
            </button>
          </>
        )}

        {!success && (
          <p className="mt-5 text-center text-sm text-gray-500">
            Entered the wrong email?{' '}
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="font-semibold text-green-600 hover:text-green-700 hover:underline"
            >
              Register again
            </button>
          </p>
        )}
      </form>
    </div>
  );
}