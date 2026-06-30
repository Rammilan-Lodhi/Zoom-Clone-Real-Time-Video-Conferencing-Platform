import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { X, Hash } from 'lucide-react';
import { getMeeting } from '../services/meetingService';
import { getErrorMessage } from '../utils/helpers';

const JoinMeetingModal = ({ onClose, prefillId }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { meetingId: prefillId || '' },
  });

  const onSubmit = async (data) => {
    const id = data.meetingId.trim().toUpperCase();
    setLoading(true);
    try {
      await getMeeting(id);
      navigate(`/meeting/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="glass-card w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
              <Hash size={20} className="text-green-400" />
            </div>
            <h2 className="text-lg font-semibold text-white">Join Meeting</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Meeting ID</label>
            <input
              type="text"
              placeholder="Enter meeting ID"
              className={`input-field uppercase tracking-wider ${errors.meetingId ? 'border-red-500' : ''}`}
              {...register('meetingId', {
                required: 'Meeting ID is required.',
                minLength: { value: 4, message: 'Please enter a valid Meeting ID.' },
              })}
            />
            {errors.meetingId && <p className="text-red-400 text-xs mt-1">{errors.meetingId.message}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Joining...' : 'Join Meeting'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default JoinMeetingModal;
