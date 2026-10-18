import { useEffect, useState } from 'react';
import { useInitGroupPaymentMutation } from './groupApiSlice';
import { useGetFriendListQuery } from '../friends/friendApiSlice';
import {
  X,
  Users,
  CreditCard,
  Check,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
  UserPlus,
  ArrowRight,
  Wallet,
} from 'lucide-react';

const GROUP_FEE = 100;

export default function CreateGroupModal({ isOpen, onClose }) {
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [formError, setFormError] = useState('');
  const [nameError, setNameError] = useState('');

  const {
    data: friendsRes,
    isLoading: isLoadingFriends,
    isError: isFriendsError,
    refetch: refetchFriends,
  } = useGetFriendListQuery(undefined, {
    skip: !isOpen,
  });

  const friends = friendsRes?.data || [];

  const [initPayment, { isLoading }] =
    useInitGroupPaymentMutation();

  useEffect(() => {
    if (isOpen) {
      setFormError('');
      setNameError('');
    }
  }, [isOpen]);

  const handleClose = () => {
    if (isLoading) return;

    setGroupName('');
    setSelectedMembers([]);
    setFormError('');
    setNameError('');
    onClose();
  };

  const handleToggleMember = (friendId) => {
    setSelectedMembers((previous) =>
      previous.includes(friendId)
        ? previous.filter((id) => id !== friendId)
        : [...previous, friendId]
    );

    setFormError('');
  };

  const handleGroupNameChange = (event) => {
    setGroupName(event.target.value);
    setNameError('');
    setFormError('');
  };

  const handleCreateGroup = async (event) => {
    event.preventDefault();

    setFormError('');
    setNameError('');

    const trimmedName = groupName.trim();

    if (!trimmedName) {
      setNameError('Please enter a group name.');
      return;
    }

    if (trimmedName.length < 3) {
      setNameError(
        'Group name must contain at least 3 characters.'
      );
      return;
    }

    if (trimmedName.length > 50) {
      setNameError(
        'Group name cannot exceed 50 characters.'
      );
      return;
    }

    if (selectedMembers.length === 0) {
      setFormError(
        'Select at least one friend to create your group.'
      );
      return;
    }

    try {
      const response = await initPayment({
        groupName: trimmedName,
        members: selectedMembers,
      }).unwrap();

      if (response?.success && response?.gatewayUrl) {
        // Redirect to the payment gateway
        window.location.href = response.gatewayUrl;
        return;
      }

      setFormError(
        response?.message ||
          'Unable to initialize payment. Please try again.'
      );
    } catch (error) {
      setFormError(
        error?.data?.message ||
          error?.error ||
          'Payment could not be initialized. Please try again.'
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-group-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-600 px-6 py-6 text-white sm:px-7">
          <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
          <div className="absolute -bottom-12 right-24 h-24 w-24 rounded-full bg-white/10" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/15">
                <Users className="h-6 w-6" />
              </div>

              <div>
                <h2
                  id="create-group-title"
                  className="text-xl font-bold tracking-tight"
                >
                  Create a Group
                </h2>

                <p className="mt-1 text-sm text-blue-100">
                  Bring your friends together
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              aria-label="Close modal"
              className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative mt-5 flex items-center gap-2 text-sm text-blue-100">
            <ShieldCheck className="h-4 w-4" />
            Secure checkout powered by your payment gateway
          </div>
        </div>

        {/* Scrollable Form Content */}
        <form
          onSubmit={handleCreateGroup}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
            {/* Error Banner */}
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                <div className="flex-1">
                  <p className="font-semibold">
                    Unable to continue
                  </p>
                  <p className="mt-1 leading-5">
                    {formError}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setFormError('')}
                  aria-label="Dismiss error"
                  className="rounded p-1 hover:bg-red-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Group Name */}
            <section>
              <label
                htmlFor="groupName"
                className="mb-2 block text-sm font-semibold text-gray-800"
              >
                Group name
                <span className="ml-1 text-red-500">*</span>
              </label>

              <input
                id="groupName"
                type="text"
                placeholder="e.g. Project Team"
                value={groupName}
                onChange={handleGroupNameChange}
                maxLength={50}
                disabled={isLoading}
                aria-invalid={Boolean(nameError)}
                aria-describedby={
                  nameError ? 'group-name-error' : 'group-name-hint'
                }
                className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-gray-50 ${
                  nameError
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-gray-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              />

              <div className="mt-1.5 flex items-start justify-between gap-3">
                {nameError ? (
                  <p
                    id="group-name-error"
                    className="text-xs text-red-600"
                  >
                    {nameError}
                  </p>
                ) : (
                  <p id="group-name-hint" className="text-xs text-gray-400">
                    Choose a name your friends will recognize.
                  </p>
                )}

                <span className="shrink-0 text-xs text-gray-400">
                  {groupName.length}/50
                </span>
              </div>
            </section>

            {/* Friends Selection */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">
                    Add friends
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Choose the members of your group.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  <Users className="h-3.5 w-3.5" />
                  {selectedMembers.length} selected
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                {isLoadingFriends ? (
                  <div className="flex flex-col items-center justify-center py-10">
                    <LoaderCircle className="h-6 w-6 animate-spin text-blue-600" />

                    <p className="mt-3 text-sm text-gray-500">
                      Loading your friends...
                    </p>
                  </div>
                ) : isFriendsError ? (
                  <div className="p-5 text-center">
                    <AlertCircle className="mx-auto h-8 w-8 text-red-500" />

                    <p className="mt-2 text-sm font-medium text-gray-700">
                      Could not load your friends.
                    </p>

                    <button
                      type="button"
                      onClick={() => refetchFriends()}
                      className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Try again
                    </button>
                  </div>
                ) : friends.length === 0 ? (
                  <div className="px-5 py-9 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                      <UserPlus className="h-6 w-6 text-gray-400" />
                    </div>

                    <p className="mt-3 text-sm font-semibold text-gray-700">
                      No friends yet
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Add some friends before creating a group.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-64 divide-y divide-gray-100 overflow-y-auto">
                    {friends.map((friend) => {
                      const isSelected = selectedMembers.includes(
                        friend._id
                      );

                      return (
                        <label
                          key={friend._id}
                          htmlFor={`friend-${friend._id}`}
                          className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition ${
                            isSelected
                              ? 'bg-blue-50/80'
                              : 'hover:bg-gray-50'
                          } ${
                            isLoading
                              ? 'cursor-not-allowed opacity-60'
                              : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {friend.profilePicture?.url ? (
                              <img
                                src={friend.profilePicture.url}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded-full border border-gray-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-sm font-bold text-blue-700">
                                {friend.name?.[0]?.toUpperCase() || '?'}
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-gray-800">
                                {friend.name}
                              </p>

                              {friend.email && (
                                <p className="mt-0.5 truncate text-xs text-gray-500">
                                  {friend.email}
                                </p>
                              )}
                            </div>
                          </div>

                          <input
                            id={`friend-${friend._id}`}
                            type="checkbox"
                            checked={isSelected}
                            disabled={isLoading}
                            onChange={() =>
                              handleToggleMember(friend._id)
                            }
                            className="h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedMembers.length > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-green-700">
                  <Check className="h-3.5 w-3.5" />
                  {selectedMembers.length} friend
                  {selectedMembers.length === 1 ? '' : 's'} will be
                  included in your group.
                </p>
              )}
            </section>

            {/* Payment Summary */}
            <section className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Wallet className="h-4 w-4 text-blue-700" />
                <h3 className="text-sm font-semibold text-gray-800">
                  Payment summary
                </h3>
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-gray-600">
                  Group creation fee
                </span>

                <span className="font-medium text-gray-800">
                  ৳{GROUP_FEE.toFixed(2)}
                </span>
              </div>

              <div className="my-3 border-t border-blue-100" />

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-gray-800">
                  Total payable
                </span>

                <span className="text-xl font-bold tracking-tight text-blue-700">
                  ৳{GROUP_FEE.toFixed(2)}
                </span>
              </div>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                You will be redirected to the payment gateway to
                complete your payment.
              </p>
            </section>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 bg-gray-50/80 px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={
                isLoading ||
                isLoadingFriends ||
                isFriendsError ||
                friends.length === 0
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
            >
              {isLoading ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  <span>Preparing secure payment...</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-5 w-5" />
                  <span>Pay ৳100 & Create Group</span>
                  <ArrowRight className="ml-auto h-4 w-4" />
                </>
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-gray-500">
              <ShieldCheck className="h-3.5 w-3.5" />
              Your payment will be processed securely.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}