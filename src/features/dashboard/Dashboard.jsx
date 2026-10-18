import { useState, useEffect } from 'react';
import {
  useGetProfileQuery,
  useUpdateProfileMutation,
} from '../user/userApiSlice';
import Navbar from '../../components/Navbar';
import { Camera, Save, CheckCircle, AlertCircle } from 'lucide-react';

export default function Dashboard() {
  const {
    data: profileResponse,
    isLoading,
    isError,
  } = useGetProfileQuery();

  const [
    updateProfile,
    { isLoading: isUpdating },
  ] = useUpdateProfileMutation();

  const user = profileResponse?.data;

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    address: '',
    phone: '',
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Load profile data into the form
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || '',
        address: user.address || '',
        phone: user.phone || '',
      });

      if (!selectedImage) {
        setPreviewUrl(user.profilePicture?.url || '');
      }
    }
  }, [user, selectedImage]);

  // Generate and clean up local image preview URLs
  useEffect(() => {
    if (!selectedImage) return;

    const objectUrl = URL.createObjectURL(selectedImage);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedImage]);

  // Clear feedback when the user edits the form
  const clearFeedback = () => {
    setFormError('');
    setSuccessMessage('');
  };

  // Handle text input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    clearFeedback();
  };

  // Handle profile image selection
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    clearFeedback();

    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file.');
      e.target.value = '';
      return;
    }

    setSelectedImage(file);
  };

  // Update user profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    clearFeedback();

    if (!formData.name.trim()) {
      setFormError('Full name is required.');
      return;
    }

    try {
      const data = new FormData();

      data.append('name', formData.name.trim());
      data.append('bio', formData.bio);
      data.append('address', formData.address);
      data.append('phone', formData.phone);

      if (selectedImage) {
        data.append('profilePicture', selectedImage);
      }

      await updateProfile(data).unwrap();

      setSuccessMessage('Your profile has been updated successfully.');
      setSelectedImage(null);
    } catch (err) {
      setFormError(
        err?.data?.message ||
          err?.error ||
          'Failed to update your profile. Please try again.'
      );
    }
  };

  const inputClass =
    'w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none text-sm transition disabled:bg-gray-50 disabled:cursor-not-allowed';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex justify-center items-center py-24">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500 text-sm">
              Loading profile...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-16">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
          >
            <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
            <div>
              <h3 className="font-semibold">
                Unable to load your profile
              </h3>
              <p className="text-sm mt-1">
                Please refresh the page or log in again if your session has expired.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto py-10 px-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          {/* Page Header */}
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-gray-800">
              User Profile
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Manage your personal information and profile picture.
            </p>
          </div>

          {/* Success Message */}
          {successMessage && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700"
            >
              <CheckCircle className="w-5 h-5 mt-0.5 shrink-0" />

              <div>
                <p className="font-semibold text-sm">
                  Profile updated
                </p>
                <p className="text-sm mt-1">
                  {successMessage}
                </p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {formError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
            >
              <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />

              <div>
                <p className="font-semibold text-sm">
                  Unable to update profile
                </p>
                <p className="text-sm mt-1">
                  {formError}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Avatar */}
            <div className="flex items-center gap-5 pb-6 border-b border-gray-100">
              <div className="relative shrink-0">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Profile avatar"
                    className="w-24 h-24 rounded-full object-cover border-2 border-blue-500"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-3xl font-bold">
                    {user.name?.[0]?.toUpperCase() || '?'}
                  </div>
                )}

                <label
                  className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 shadow transition"
                  title="Change profile picture"
                >
                  <Camera className="w-4 h-4" />

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    disabled={isUpdating}
                  />
                </label>
              </div>

              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-800 break-words">
                  {user.name}
                </h3>

                <p className="text-sm text-gray-500 break-all">
                  {user.email}
                </p>

                <p className="text-xs text-gray-400 mt-2">
                  Choose an image to update your avatar.
                </p>
              </div>
            </div>

            {/* Full Name & Phone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter your full name"
                  maxLength={80}
                  required
                  disabled={isUpdating}
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Phone Number
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="01700000000"
                  value={formData.phone}
                  onChange={handleChange}
                  className={inputClass}
                  disabled={isUpdating}
                />
              </div>
            </div>

            {/* Bio */}
            <div>
              <label
                htmlFor="bio"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Bio
              </label>

              <textarea
                id="bio"
                name="bio"
                rows={4}
                placeholder="Tell something about yourself..."
                value={formData.bio}
                onChange={handleChange}
                className={`${inputClass} resize-y`}
                disabled={isUpdating}
              />
            </div>

            {/* Address */}
            <div>
              <label
                htmlFor="address"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Address
              </label>

              <input
                id="address"
                name="address"
                type="text"
                placeholder="Dhaka, Bangladesh"
                value={formData.address}
                onChange={handleChange}
                className={inputClass}
                disabled={isUpdating}
              />
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdating}
                className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-medium text-sm hover:bg-blue-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isUpdating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}