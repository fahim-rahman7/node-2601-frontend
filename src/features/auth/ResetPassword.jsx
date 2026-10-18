import { useState } from 'react';
import { useResetPasswordMutation } from './authApiSlice';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(false);

  const [resetPassword, { isLoading }] =
    useResetPasswordMutation();

  // ==========================================
  // VALIDATION
  // ==========================================

  const validatePassword = (password) => {
    if (!password) {
      return 'New password is required.';
    }

    if (password.trim().length === 0) {
      return 'Password cannot contain only spaces.';
    }

    if (password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }

    if (password.length > 128) {
      return 'Password must not exceed 128 characters.';
    }

    return '';
  };

  const validateConfirmPassword = (password) => {
    if (!password) {
      return 'Please confirm your new password.';
    }

    if (password !== newPassword) {
      return 'Passwords do not match.';
    }

    return '';
  };

  // ==========================================
  // INPUT HANDLERS
  // ==========================================

  const handleNewPasswordChange = (e) => {
    const value = e.target.value;

    setNewPassword(value);
    setErrors((prev) => ({
      ...prev,
      newPassword: '',
      confirmPassword:
        confirmPassword && confirmPassword !== value
          ? 'Passwords do not match.'
          : '',
    }));

    setFormError('');
  };

  const handleConfirmPasswordChange = (e) => {
    const value = e.target.value;

    setConfirmPassword(value);

    setErrors((prev) => ({
      ...prev,
      confirmPassword:
        value && value !== newPassword
          ? 'Passwords do not match.'
          : '',
    }));

    setFormError('');
  };

  // ==========================================
  // SUBMIT
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrors({});
    setFormError('');

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      setFormError(
        'This password reset link is invalid. Please request a new reset link.'
      );
      return;
    }

    const newPasswordError =
      validatePassword(newPassword);

    const confirmPasswordError =
      validateConfirmPassword(confirmPassword);

    if (newPasswordError || confirmPasswordError) {
      setErrors({
        newPassword: newPasswordError,
        confirmPassword: confirmPasswordError,
      });

      return;
    }

    try {
      await resetPassword({
        token,
        newPassword,
        confirmPassword,
      }).unwrap();

      setSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      const message =
        error?.data?.message ||
        'Unable to reset password. Please try again.';

      const lowerMessage = message.toLowerCase();

      if (
        lowerMessage.includes('password') &&
        lowerMessage.includes('match')
      ) {
        setErrors({
          confirmPassword: message,
        });
      } else if (
        lowerMessage.includes('password') &&
        (
          lowerMessage.includes('character') ||
          lowerMessage.includes('required') ||
          lowerMessage.includes('spaces')
        )
      ) {
        setErrors({
          newPassword: message,
        });
      } else {
        setFormError(message);
      }
    }
  };

  // ==========================================
  // INPUT STYLES
  // ==========================================

  const getInputClass = (field) => {
    return `w-full rounded-lg border p-3 outline-none transition focus:ring-2 ${
      errors[field]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
    }`;
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-md"
      >
        {/* Header */}

        <div className="mb-6 text-center">
          <div
            className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
              success ? 'bg-green-50' : 'bg-blue-50'
            }`}
          >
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
                className="h-7 w-7 text-blue-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="5"
                  width="18"
                  height="14"
                  rx="2"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m3 7 9 6 9-6"
                />
              </svg>
            )}
          </div>

          <h2 className="text-2xl font-bold text-gray-800">
            {success ? 'Password Reset!' : 'Reset Password'}
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            {success
              ? 'Your password has been updated successfully.'
              : 'Create a new password for your account.'}
          </p>
        </div>

        {/* Success State */}

        {success ? (
          <>
            <div
              role="status"
              className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm leading-6 text-green-700"
            >
              Your password has been reset successfully. You can
              now log in using your new password.
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('/login', { replace: true })
              }
              className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-700"
            >
              Continue to Login
            </button>
          </>
        ) : (
          <>
            {/* General Error */}

            {formError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <svg
                  className="mt-0.5 h-5 w-5 shrink-0"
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

                <p>{formError}</p>
              </div>
            )}

            {/* New Password */}

            <div className="mb-4">
              <label
                htmlFor="newPassword"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                New Password
              </label>

              <input
                id="newPassword"
                name="newPassword"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={handleNewPasswordChange}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                aria-invalid={Boolean(errors.newPassword)}
                aria-describedby={
                  errors.newPassword
                    ? 'new-password-error'
                    : 'password-hint'
                }
                className={getInputClass('newPassword')}
                disabled={isLoading}
              />

              {errors.newPassword ? (
                <p
                  id="new-password-error"
                  className="mt-1.5 text-sm text-red-600"
                >
                  {errors.newPassword}
                </p>
              ) : (
                <p
                  id="password-hint"
                  className="mt-1.5 text-xs text-gray-400"
                >
                  Use 5–128 characters.
                </p>
              )}
            </div>

            {/* Confirm Password */}

            <div className="mb-6">
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Confirm Password
              </label>

              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={handleConfirmPasswordChange}
                autoComplete="new-password"
                maxLength={128}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword
                    ? 'confirm-password-error'
                    : undefined
                }
                className={getInputClass('confirmPassword')}
                disabled={isLoading}
              />

              {errors.confirmPassword && (
                <p
                  id="confirm-password-error"
                  className="mt-1.5 text-sm text-red-600"
                >
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit Button */}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading
                ? 'Resetting Password...'
                : 'Reset Password'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}