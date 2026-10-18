import { useState } from 'react';
import {
  useRegisterMutation,
  useGoogleLoginMutation,
} from './authApiSlice';
import { useDispatch } from 'react-redux';
import { setCredentials } from './authSlice';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const [register, { isLoading }] = useRegisterMutation();

  const [googleLogin, { isLoading: isGoogleLoading }] =
    useGoogleLoginMutation();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Convert API errors into inline field errors or a form error
  const showError = (error, isGoogle = false) => {
    const message =
      error?.data?.message ||
      error?.data?.error ||
      error?.message ||
      (isGoogle
        ? 'Google sign-up failed. Please try again.'
        : 'Registration failed. Please try again.');

    const lowerMessage = message.toLowerCase();

    if (!isGoogle && lowerMessage.includes('email')) {
      setErrors((prev) => ({
        ...prev,
        email: message,
      }));
      return;
    }

    if (!isGoogle && lowerMessage.includes('password')) {
      setErrors((prev) => ({
        ...prev,
        password: message,
      }));
      return;
    }

    if (!isGoogle && lowerMessage.includes('name')) {
      setErrors((prev) => ({
        ...prev,
        name: message,
      }));
      return;
    }

    setFormError(message);
  };

  // Update fields and clear the relevant error
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));

    setFormError('');
  };

  // Register using email and password
  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrors({});
    setFormError('');

    try {
      await register(formData).unwrap();

      navigate('/verify-otp', {
        state: { email: formData.email },
      });
    } catch (error) {
      showError(error);
    }
  };

  // Reusable input styling
  const inputClass = (field) =>
    `w-full p-2.5 border rounded-lg outline-none transition focus:ring-2 ${
      errors[field]
        ? 'border-red-500 focus:ring-red-100 focus:border-red-500'
        : 'border-gray-300 focus:ring-blue-100 focus:border-blue-500'
    }`;

  return (
    <div className="min-h-screen flex justify-center items-center bg-gray-50 px-4 py-8">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white p-8 rounded-xl shadow-md w-full max-w-sm border border-gray-200"
      >
        <h2 className="text-2xl font-bold mb-2 text-center text-gray-800">
          Create Account
        </h2>

        <p className="text-sm text-gray-500 text-center mb-6">
          Create your account to get started.
        </p>

        {/* General error message */}
        {formError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <span className="font-bold">!</span>
            <p>{formError}</p>
          </div>
        )}

        {/* Name */}
        <div className="mb-4">
          <label
            htmlFor="name"
            className="block text-gray-700 text-sm font-semibold mb-2"
          >
            Name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            placeholder="John Doe"
            value={formData.name}
            onChange={handleChange}
            className={inputClass('name')}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'name-error' : undefined}
            required
          />

          {errors.name && (
            <p
              id="name-error"
              className="mt-1.5 text-sm text-red-600"
            >
              {errors.name}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="mb-4">
          <label
            htmlFor="email"
            className="block text-gray-700 text-sm font-semibold mb-2"
          >
            Email
          </label>

          <input
            id="email"
            name="email"
            type="email"
            placeholder="example@mail.com"
            value={formData.email}
            onChange={handleChange}
            className={inputClass('email')}
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            required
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
        <div className="mb-6">
          <label
            htmlFor="password"
            className="block text-gray-700 text-sm font-semibold mb-2"
          >
            Password
          </label>

          <input
            id="password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            className={inputClass('password')}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? 'password-error' : undefined
            }
            required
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

        {/* Register Button */}
        <button
          type="submit"
          disabled={isLoading || isGoogleLoading}
          className="w-full bg-blue-600 text-white p-2.5 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Registering...' : 'Register'}
        </button>

        {/* Divider */}
        <div className="flex items-center my-5">
          <div className="flex-grow border-t border-gray-300" />
          <span className="px-3 text-gray-400 text-xs uppercase">
            OR
          </span>
          <div className="flex-grow border-t border-gray-300" />
        </div>

        {/* Google Register/Login */}
        <div className="flex justify-center mb-4 w-full overflow-hidden">
          <GoogleLogin
            onSuccess={async (credentialResponse) => {
              setErrors({});
              setFormError('');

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
                showError(error, true);
              }
            }}
            onError={() => {
              setFormError(
                'Google sign-up failed. Please try again.'
              );
            }}
            width="100%"
          />
        </div>

        {isGoogleLoading && (
          <p className="text-sm text-center text-gray-500 mb-3">
            Signing in with Google...
          </p>
        )}

        <p className="text-sm text-center text-gray-600 mt-4">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-blue-600 font-semibold hover:underline"
          >
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}