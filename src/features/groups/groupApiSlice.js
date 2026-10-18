// src/features/groups/groupApiSlice.js (বা আপনার প্রজেক্টের সঠিক পাথে)
import { apiSlice } from '../../app/apiSlice';

export const groupApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUserGroups: builder.query({
      query: () => '/groups/my-groups',
      providesTags: ['Groups'],
    }),
    getGroupMessages: builder.query({
      query: (groupId) => `/groups/${groupId}/messages`,
      providesTags: (result, error, groupId) => [{ type: 'GroupMessages', id: groupId }],
    }),
    initGroupPayment: builder.mutation({
      query: (data) => ({
        url: '/groups/init-payment',
        method: 'POST',
        body: data, // { groupName, members: [id1, id2] }
      }),
    }),
    addMemberToGroup: builder.mutation({
      query: ({ groupId, members }) => ({
        url: `/groups/${groupId}/add-member`,
        method: 'POST',
        body: { members },
      }),
      invalidatesTags: ['Groups'],
    }),
    deleteGroup: builder.mutation({
        query: (groupId) => ({
          url: `/groups/${groupId}`,
          method: 'DELETE',
        }),
        invalidatesTags: ['Groups'],
      }),
  }),
});

export const {
  useGetUserGroupsQuery,
  useGetGroupMessagesQuery,
  useInitGroupPaymentMutation,
  useAddMemberToGroupMutation,
  useDeleteGroupMutation,
} = groupApiSlice;