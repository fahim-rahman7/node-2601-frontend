import { apiSlice } from '../../app/apiSlice';

export const chatApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getChatHistory: builder.query({
      query: (friendId) => `/chat/history/${friendId}`,
      providesTags: ['Chat'],
    }),
    getConversations: builder.query({
      query: () => '/friends/list', // Friends list-kei chat conversations hisebe use kora jabe
      providesTags: ['Friends'],
    }),
  }),
});

export const {
  useGetChatHistoryQuery,
  useGetConversationsQuery,
} = chatApiSlice;