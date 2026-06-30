import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Video, Plus, LogIn, Copy, Clock, Users, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import MainLayout from '../layouts/MainLayout';
import CreateMeetingModal from '../components/CreateMeetingModal';
import JoinMeetingModal from '../components/JoinMeetingModal';
import { getUserMeetings } from '../services/meetingService';
import { copyToClipboard, generateInviteLink, formatTime, getInitials } from '../utils/helpers';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [meetings, setMeetings] = useState([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);

  useEffect(() => {
    fetchMeetings();
  }, []);

  const fetchMeetings = async () => {
    try {
      const res = await getUserMeetings();
      setMeetings(res.data.meetings);
    } catch {
      // Silent - not critical
    } finally {
      setLoadingMeetings(false);
    }
  };

  const handleCopyLink = async (meetingId) => {
    const link = generateInviteLink(meetingId);
    await copyToClipboard(link);
    toast.success('Invite link copied to clipboard.');
  };

  const getStatusColor = (status) => {
    if (status === 'active') return 'text-green-400 bg-green-400/10';
    if (status === 'ended') return 'text-gray-500 bg-gray-500/10';
    return 'text-yellow-400 bg-yellow-400/10';
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
            {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-400 mt-1">Ready to connect? Start or join a meeting.</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          <button
            onClick={() => setShowCreate(true)}
            className="glass-card p-6 flex items-center gap-4 hover:border-brand-600/50 transition-all group text-left"
          >
            <div className="w-12 h-12 bg-brand-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
              <Plus size={22} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-white">New Meeting</p>
              <p className="text-sm text-gray-400 mt-0.5">Start an instant meeting</p>
            </div>
          </button>

          <button
            onClick={() => setShowJoin(true)}
            className="glass-card p-6 flex items-center gap-4 hover:border-green-500/50 transition-all group text-left"
          >
            <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
              <LogIn size={22} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-white">Join Meeting</p>
              <p className="text-sm text-gray-400 mt-0.5">Join with a meeting ID</p>
            </div>
          </button>
        </div>

        {/* Recent Meetings */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Clock size={18} className="text-gray-500" />
              Recent Meetings
            </h2>
          </div>

          {loadingMeetings ? (
            <div className="glass-card p-8 text-center">
              <div className="w-6 h-6 border-2 border-white/20 border-t-brand-500 rounded-full animate-spin mx-auto" />
            </div>
          ) : meetings.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Video size={40} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No meetings yet</p>
              <p className="text-gray-600 text-sm mt-1">Create your first meeting to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {meetings.map((meeting) => (
                <div
                  key={meeting._id}
                  className="glass-card p-4 flex items-center gap-4 hover:border-white/10 transition-colors"
                >
                  <div className="w-10 h-10 bg-brand-700/50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Video size={18} className="text-brand-400" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{meeting.title}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-gray-500 font-mono">{meeting.meetingId}</span>
                      <span className="text-gray-700">·</span>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar size={11} />
                        {formatTime(meeting.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getStatusColor(meeting.status)}`}>
                      {meeting.status}
                    </span>

                    <button
                      onClick={() => handleCopyLink(meeting.meetingId)}
                      className="p-2 text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                      title="Copy invite link"
                    >
                      <Copy size={14} />
                    </button>

                    {meeting.status !== 'ended' && (
                      <button
                        onClick={() => navigate(`/meeting/${meeting.meetingId}`)}
                        className="btn-primary py-1.5 px-3 text-sm"
                      >
                        Rejoin
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreate && <CreateMeetingModal onClose={() => setShowCreate(false)} />}
      {showJoin && <JoinMeetingModal onClose={() => setShowJoin(false)} />}
    </MainLayout>
  );
};

export default Dashboard;
