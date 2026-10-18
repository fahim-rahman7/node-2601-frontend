import { useState } from 'react';
import {
  useGetSuggestionsQuery,
  useGetIncomingRequestsQuery,
  useGetSentRequestsQuery,
  useGetFriendListQuery,
  useSendRequestMutation,
  useAcceptRequestMutation,
  useRejectRequestMutation,
  useCancelRequestMutation,
} from './friendApiSlice';
import Navbar from '../../components/Navbar';
import {
  UserPlus,
  Check,
  X,
  Clock,
  MessageSquare,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function FriendsPage() {
  const [activeTab, setActiveTab] = useState('suggestions');
  const navigate = useNavigate();


  // ==========================================
  // 1. RTK QUERY
  // ==========================================

  const {
    data: suggestionsRes,
    isLoading: loadingSuggestions,
    refetch: refetchSuggestions,
  } = useGetSuggestionsQuery();

  const {
    data: incomingRes,
    isLoading: loadingIncoming,
    refetch: refetchIncoming,
  } = useGetIncomingRequestsQuery();

  const {
    data: sentRes,
    isLoading: loadingSent,
    refetch: refetchSent,
  } = useGetSentRequestsQuery();

  const {
    data: friendsRes,
    isLoading: loadingFriends,
    refetch: refetchFriends,
  } = useGetFriendListQuery();

  const [sendRequest] = useSendRequestMutation();
  const [acceptRequest] = useAcceptRequestMutation();
  const [rejectRequest] = useRejectRequestMutation();
  const [cancelRequest] = useCancelRequestMutation();

  // API Response Data
  const suggestions = suggestionsRes?.data || [];
  const incomingRequests = incomingRes?.data || [];
  const sentRequests = sentRes?.data || [];
  const friends = friendsRes?.data || [];

 

  // ==========================================
  // 3. SEND FRIEND REQUEST
  // ==========================================

  const handleSendRequest = async (recipientId) => {
    try {
      await sendRequest(recipientId).unwrap();

      console.log(
        '✅ Friend request sent successfully'
      );

      // Update sender's own data without page reload
      refetchSuggestions();
      refetchSent();
    } catch (error) {
      console.error(
        '❌ Send friend request error:',
        error
      );

      alert(
        error?.data?.message ||
          'Failed to send friend request.'
      );
    }
  };

  // ==========================================
  // 4. ACCEPT FRIEND REQUEST
  // ==========================================

  const handleAcceptRequest = async (requestId) => {
    try {
      await acceptRequest(requestId).unwrap();

      console.log(
        '✅ Friend request accepted successfully'
      );

      refetchIncoming();
      refetchFriends();
      refetchSuggestions();
    } catch (error) {
      console.error(
        '❌ Accept request error:',
        error
      );

      alert(
        error?.data?.message ||
          'Failed to accept friend request.'
      );
    }
  };

  // ==========================================
  // 5. REJECT FRIEND REQUEST
  // ==========================================

  const handleRejectRequest = async (requestId) => {
    try {
      await rejectRequest(requestId).unwrap();

      console.log(
        '✅ Friend request rejected'
      );

      refetchIncoming();
      refetchSuggestions();
    } catch (error) {
      console.error(
        '❌ Reject request error:',
        error
      );

      alert(
        error?.data?.message ||
          'Failed to reject friend request.'
      );
    }
  };

  // ==========================================
  // 6. CANCEL SENT REQUEST
  // ==========================================

  const handleCancelRequest = async (requestId) => {
    try {
      await cancelRequest(requestId).unwrap();

      console.log(
        '✅ Friend request canceled'
      );

      refetchSent();
      refetchSuggestions();
    } catch (error) {
      console.error(
        '❌ Cancel request error:',
        error
      );

      alert(
        error?.data?.message ||
          'Failed to cancel friend request.'
      );
    }
  };

  // ==========================================
  // 7. UI
  // ==========================================

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto py-8 px-4">

        {/* Tabs Header */}

        <div className="flex space-x-6 border-b border-gray-200 mb-6 overflow-x-auto">

          <button
            onClick={() => setActiveTab('suggestions')}
            className={`pb-3 font-semibold text-sm border-b-2 whitespace-nowrap ${
              activeTab === 'suggestions'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Suggestions ({suggestions.length})
          </button>

          <button
            onClick={() => setActiveTab('incoming')}
            className={`pb-3 font-semibold text-sm border-b-2 whitespace-nowrap ${
              activeTab === 'incoming'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Friend Requests ({incomingRequests.length})
          </button>

          <button
            onClick={() => setActiveTab('sent')}
            className={`pb-3 font-semibold text-sm border-b-2 whitespace-nowrap ${
              activeTab === 'sent'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Sent Requests ({sentRequests.length})
          </button>

          <button
            onClick={() => setActiveTab('list')}
            className={`pb-3 font-semibold text-sm border-b-2 whitespace-nowrap ${
              activeTab === 'list'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Friends ({friends.length})
          </button>

        </div>

        {/* ================================== */}
        {/* TAB 1: FRIEND SUGGESTIONS           */}
        {/* ================================== */}

        {activeTab === 'suggestions' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              People You May Know
            </h2>

            {loadingSuggestions ? (
              <p className="text-gray-500">
                Loading suggestions...
              </p>
            ) : suggestions.length === 0 ? (
              <p className="text-gray-500">
                No suggestions available right now.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {suggestions.map((user) => (
                  <div
                    key={user._id}
                    className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">

                      {user.profilePicture?.url ? (
                        <img
                          src={user.profilePicture.url}
                          alt=""
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                          {user.name?.[0]?.toUpperCase()}
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {user.name}
                        </h4>

                        <p className="text-xs text-gray-500 truncate w-40">
                          {user.email}
                        </p>
                      </div>

                    </div>

                    <button
                      onClick={() =>
                        handleSendRequest(user._id)
                      }
                      className="flex items-center space-x-1 bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md text-xs font-semibold hover:bg-blue-100 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" />

                      <span>Add Friend</span>
                    </button>

                  </div>
                ))}

              </div>
            )}
          </div>
        )}

        {/* ================================== */}
        {/* TAB 2: INCOMING FRIEND REQUESTS     */}
        {/* ================================== */}

        {activeTab === 'incoming' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Incoming Requests
            </h2>

            {loadingIncoming ? (
              <p className="text-gray-500">
                Loading requests...
              </p>
            ) : incomingRequests.length === 0 ? (
              <p className="text-gray-500">
                No pending friend requests.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {incomingRequests.map((req) => (
                  <div
                    key={req._id}
                    className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">

                      {req.sender?.profilePicture?.url ? (
                        <img
                          src={req.sender.profilePicture.url}
                          alt=""
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold">
                          {req.sender?.name?.[0]?.toUpperCase()}
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {req.sender?.name}
                        </h4>

                        <p className="text-xs text-gray-500">
                          Sent you a request
                        </p>
                      </div>

                    </div>

                    <div className="flex space-x-2">

                      <button
                        onClick={() =>
                          handleAcceptRequest(req._id)
                        }
                        className="bg-green-600 text-white p-2 rounded-md hover:bg-green-700 transition"
                        title="Accept"
                      >
                        <Check className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() =>
                          handleRejectRequest(req._id)
                        }
                        className="bg-red-50 text-red-600 p-2 rounded-md hover:bg-red-100 transition"
                        title="Reject"
                      >
                        <X className="w-4 h-4" />
                      </button>

                    </div>

                  </div>
                ))}

              </div>
            )}
          </div>
        )}

        {/* ================================== */}
        {/* TAB 3: SENT FRIEND REQUESTS         */}
        {/* ================================== */}

        {activeTab === 'sent' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Sent Requests
            </h2>

            {loadingSent ? (
              <p className="text-gray-500">
                Loading sent requests...
              </p>
            ) : sentRequests.length === 0 ? (
              <p className="text-gray-500">
                You haven't sent any pending requests.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {sentRequests.map((req) => (
                  <div
                    key={req._id}
                    className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">

                      {req.recipient?.profilePicture?.url ? (
                        <img
                          src={req.recipient.profilePicture.url}
                          alt=""
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600 font-bold">
                          {req.recipient?.name?.[0]?.toUpperCase()}
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {req.recipient?.name}
                        </h4>

                        <p className="text-xs text-yellow-600 flex items-center mt-0.5">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending Request
                        </p>
                      </div>

                    </div>

                    <button
                      onClick={() =>
                        handleCancelRequest(req._id)
                      }
                      className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-md text-xs font-semibold hover:bg-red-50 hover:text-red-600 transition"
                    >
                      Cancel
                    </button>

                  </div>
                ))}

              </div>
            )}
          </div>
        )}

        {/* ================================== */}
        {/* TAB 4: MY FRIEND LIST               */}
        {/* ================================== */}

        {activeTab === 'list' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              My Friends
            </h2>

            {loadingFriends ? (
              <p className="text-gray-500">
                Loading friends...
              </p>
            ) : friends.length === 0 ? (
              <p className="text-gray-500">
                You have no friends added yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {friends.map((friend) => (
                  <div
                    key={friend._id}
                    className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">

                      {friend.profilePicture?.url ? (
                        <img
                          src={friend.profilePicture.url}
                          alt=""
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold">
                          {friend.name?.[0]?.toUpperCase()}
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {friend.name}
                        </h4>

                        <p className="text-xs text-gray-500">
                          {friend.email}
                        </p>
                      </div>

                    </div>

                    <button
                      onClick={() =>
                        navigate('/chat', {
                          state: { friend },
                        })
                      }
                      className="flex items-center space-x-1.5 bg-blue-600 text-white px-3 py-1.5 rounded-md text-xs font-semibold hover:bg-blue-700 transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />

                      <span>Message</span>
                    </button>

                  </div>
                ))}

              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}