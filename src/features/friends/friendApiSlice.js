import {
  apiSlice
} from '../../app/apiSlice';

export const friendApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // 1. Get Friend Suggestions
    getSuggestions: builder.query({
      query: () => '/friends/suggestions',
      providesTags: ['Friends'],
    }),
    // 2. Get Incoming Friend Requests
    getIncomingRequests: builder.query({
      query: () => '/friends/requests',
      providesTags: ['Friends'],
    }),
    // 3. Get Sent Friend Requests
    getSentRequests: builder.query({
      query: () => '/friends/sent-requests',
      providesTags: ['Friends'],
    }),
    // 4. Get Friend List
    getFriendList: builder.query({
      query: () => '/friends/list',
      providesTags: ['Friends'],
    }),
    // 5. Send Friend Request
    sendRequest: builder.mutation({
      query: (recipientId) => ({
        url: `/friends/send/${recipientId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Friends'], // Cache clear korbe jate suggestions & sent requests auto-update hoy
    }),
    // 6. Accept Friend Request
    acceptRequest: builder.mutation({
      query: (requestId) => ({
        url: `/friends/accept/${requestId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Friends'],
    }),
    // 7. Reject Friend Request
    rejectRequest: builder.mutation({
      query: (requestId) => ({
        url: `/friends/reject/${requestId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Friends'],
    }),
    // 8. Cancel Sent Request
    cancelRequest: builder.mutation({
      query: (requestId) => ({
        url: `/friends/cancel/${requestId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Friends'],
    }),
    // friendApiSlice.js এর ভেতরে:
    getOnlineFriends: builder.query({
      query: () => '/friends/online',
      providesTags: ['Friends'],
    }),
  }),
});

export const {
  useGetSuggestionsQuery,
  useGetIncomingRequestsQuery,
  useGetSentRequestsQuery,
  useGetFriendListQuery,
  useSendRequestMutation,
  useAcceptRequestMutation,
  useRejectRequestMutation,
  useCancelRequestMutation,
  useGetOnlineFriendsQuery
} = friendApiSlice;