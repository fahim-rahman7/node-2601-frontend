import { useState } from 'react';
import {
  useLoginMutation,
  useGoogleLoginMutation,
} from './authApiSlice';
import { useDispatch } from 'react-redux';
import { setCredentials } from './authSlice';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const [login, { isLoading }] = useLoginMutation();

  const [googleLogin, { isLoading: isGoogleLoading }] =
    useGoogleLoginMutation();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // ==========================================
  // VALIDATION
  // ==========================================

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

  const validatePassword = (value) => {
    if (!value) {
      return 'Password is required.';
    }

    if (value.length > 128) {
      return 'Invalid email or password.';
    }

    return '';
  };

  // ==========================================
  // HANDLE INPUT CHANGE
  // ==========================================

  const handleEmailChange = (e) => {
    setEmail(e.target.value);

    setErrors((prev) => ({
      ...prev,
      email: '',
    }));

    setFormError('');
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);

    setErrors((prev) => ({
      ...prev,
      password: '',
    }));

    setFormError('');
  };

  // ==========================================
  // HANDLE API ERROR
  // ==========================================

  const showLoginError = (error) => {
    const message =
      error?.data?.message ||
      'Unable to log in. Please try again.';

    const normalizedMessage = message.toLowerCase();

    if (
      normalizedMessage.includes('valid email address') ||
      normalizedMessage.includes('email is required')
    ) {
      setErrors((prev) => ({
        ...prev,
        email: message,
      }));

      return;
    }

    if (
      normalizedMessage === 'password is required!'
    ) {
      setErrors((prev) => ({
        ...prev,
        password: message,
      }));

      return;
    }

    // Keep credential errors generic
    setFormError(message);
  };

  // ==========================================
  // NORMAL LOGIN
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrors({});
    setFormError('');

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (emailError || passwordError) {
      setErrors({
        email: emailError,
        password: passwordError,
      });

      return;
    }

    try {
      const res = await login({
        email: email.trim().toLowerCase(),
        password,
      }).unwrap();

      dispatch(
        setCredentials({
          user: res.data,
          accessToken: res.accessToken,
        })
      );

      navigate('/dashboard');
    } catch (error) {
      showLoginError(error);
    }
  };

  // ==========================================
  // GOOGLE LOGIN
  // ==========================================

  const handleGoogleSuccess = async (credentialResponse) => {
    setErrors({});
    setFormError('');

    if (!credentialResponse?.credential) {
      setFormError(
        'Google authentication failed. Please try again.'
      );

      return;
    }

    try {
      const res = await googleLogin(
        credentialResponse.credential
      ).unwrap();

      dispatch(
        setCredentials({
          user: res.data,
          accessToken: res.accessToken,
        })
      );

      navigate('/dashboard');
    } catch (error) {
      setFormError(
        error?.data?.message ||
          'Google login failed. Please try again.'
      );
    }
  };

  // ==========================================
  // INPUT STYLES
  // ==========================================

  const getInputClass = (field) => {
    const hasError = Boolean(errors[field]);

    return `w-full rounded-lg border p-2.5 outline-none transition focus:ring-2 ${
      hasError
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
          <h2 className="text-2xl font-bold text-gray-800">
            Welcome Back
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to continue to your account.
          </p>
        </div>

        {/* General Error Message */}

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

        {/* Email */}

        <div className="mb-4">
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            Email
          </label>

          <input
            id="email"
            name="email"
            type="email"
            placeholder="example@mail.com"
            value={email}
            onChange={handleEmailChange}
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email ? 'email-error' : undefined
            }
            className={getInputClass('email')}
          />

          {errors.email && (
            <p
              id="email-error"
              className="mt-1.5 text-sm text-red-600"
            >
              {errors.email}
            </p>
          )}
        </div>

        {/* Password */}

        <div className="mb-3">
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            Password
          </label>

          <input
            id="password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={handlePasswordChange}
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? 'password-error' : undefined
            }
            className={getInputClass('password')}
          />

          {errors.password && (
            <p
              id="password-error"
              className="mt-1.5 text-sm text-red-600"
            >
              {errors.password}
            </p>
          )}
        </div>

        {/* Forgot Password */}

        <div className="mb-6 flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        {/* Login Button */}

        <button
          type="submit"
          disabled={isLoading || isGoogleLoading}
          className="mb-4 w-full rounded-lg bg-blue-600 p-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Logging in...' : 'Login'}
        </button>

        {/* Divider */}

        <div className="my-5 flex items-center">
          <div className="flex-grow border-t border-gray-300" />

          <span className="px-3 text-xs uppercase text-gray-400">
            OR
          </span>

          <div className="flex-grow border-t border-gray-300" />
        </div>

        {/* Google Login */}

        <div className="mb-4 flex w-full justify-center overflow-hidden">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              setFormError(
                'Google login failed. Please try again.'
              );
            }}
            width="100%"
          />
        </div>

        {isGoogleLoading && (
          <p className="mb-3 text-center text-sm text-gray-500">
            Signing in with Google...
          </p>
        )}

        {/* Register Link */}

        <p className="mt-4 text-center text-sm text-gray-600">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-blue-600 hover:underline"
          >
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}