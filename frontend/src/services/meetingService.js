import api from './api';

export const createMeeting = async (data) => {
  const res = await api.post('/meetings', data);
  return res.data;
};

export const getMeeting = async (meetingId) => {
  const res = await api.get(`/meetings/${meetingId}`);
  return res.data;
};

export const joinMeeting = async (meetingId) => {
  const res = await api.post(`/meetings/${meetingId}/join`);
  return res.data;
};

export const leaveMeeting = async (meetingId) => {
  const res = await api.post(`/meetings/${meetingId}/leave`);
  return res.data;
};

export const endMeeting = async (meetingId) => {
  const res = await api.post(`/meetings/${meetingId}/end`);
  return res.data;
};

export const getUserMeetings = async () => {
  const res = await api.get('/meetings');
  return res.data;
};

export const getChatMessages = async (meetingId) => {
  const res = await api.get(`/meetings/${meetingId}/chat`);
  return res.data;
};
