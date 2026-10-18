import { useState } from 'react';
import { useForgotPasswordMutation } from './authApiSlice';
import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [forgotPassword, { isLoading }] =
    useForgotPasswordMutation();

  // Email validation
  const validateEmail = (value) => {
    const normalizedEmail = value.trim();

    if (!normalizedEmail) {
      return 'Email address is required.';
    }

    if (normalizedEmail.length > 254) {
      return 'Email must not exceed 254 characters.';
    }

    const emailRegex =
      /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;

    const [localPart] = normalizedEmail.split('@');

    if (
      !emailRegex.test(normalizedEmail) ||
      normalizedEmail.includes('..') ||
      !localPart ||
      localPart.length > 64 ||
      localPart.startsWith('.') ||
      localPart.endsWith('.')
    ) {
      return 'Please enter a valid email address.';
    }

    return '';
  };

  // Handle email input
  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    setEmailError('');
    setFormError('');
    setSuccessMessage('');
  };

  // Submit forgot password request
  const handleSubmit = async (e) => {
    e.preventDefault();

    setEmailError('');
    setFormError('');
    setSuccessMessage('');

    const validationError = validateEmail(email);

    if (validationError) {
      setEmailError(validationError);
      return;
    }

    try {
      const res = await forgotPassword({
        email: email.trim().toLowerCase(),
      }).unwrap();

      setSuccessMessage(
        res?.message ||
          'If an account exists for this email, a password reset link will be sent.'
      );
    } catch (error) {
      setFormError(
        error?.data?.message ||
          'Unable to process your request. Please try again.'
      );
    }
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
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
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
          </div>

          <h2 className="text-2xl font-bold text-gray-800">
            Forgot Password?
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Enter your registered email address and we will
            help you reset your password.
          </p>
        </div>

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

        {/* Success Message */}
        {successMessage && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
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
                d="m8 12 2.5 2.5L16 9"
              />
            </svg>

            <div>
              <p className="font-semibold">
                Request submitted successfully
              </p>

              <p className="mt-1 leading-5">
                {successMessage}
              </p>
            </div>
          </div>
        )}

        {/* Email Input */}
        <div className="mb-6">
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            Email Address
          </label>

          <input
            id="email"
            name="email"
            type="email"
            placeholder="example@mail.com"
            value={email}
            onChange={handleEmailChange}
            autoComplete="email"
            aria-invalid={Boolean(emailError)}
            aria-describedby={
              emailError ? 'email-error' : undefined
            }
            disabled={isLoading}
            className={`w-full rounded-lg border p-3 outline-none transition focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-100 ${
              emailError
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
            }`}
          />

          {/* Email Error */}
          {emailError && (
            <p
              id="email-error"
              role="alert"
              className="mt-2 text-sm text-red-600"
            >
              {emailError}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="mb-4 w-full rounded-lg bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Sending Reset Link...' : 'Send Reset Link'}
        </button>

        {/* Back to Login */}
        <div className="text-center">
          <Link
            to="/login"
            className="text-sm font-medium text-gray-600 hover:text-blue-600 hover:underline"
          >
            ← Back to Login
          </Link>
        </div>
      </form>
    </div>
  );
}