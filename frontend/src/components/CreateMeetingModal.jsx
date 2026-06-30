import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { X, Video } from 'lucide-react';
import { createMeeting } from '../services/meetingService';
import { getErrorMessage } from '../utils/helpers';

const CreateMeetingModal = ({ onClose }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { title: 'My Meeting' },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await createMeeting(data);
      toast.success('Meeting created successfully.');
      navigate(`/meeting/${res.data.meeting.meetingId}`);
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
            <div className="w-10 h-10 bg-brand-600/20 rounded-xl flex items-center justify-center">
              <Video size={20} className="text-brand-500" />
            </div>
            <h2 className="text-lg font-semibold text-white">New Meeting</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Meeting title</label>
            <input
              type="text"
              placeholder="e.g. Team Standup"
              className={`input-field ${errors.title ? 'border-red-500' : ''}`}
              {...register('title', {
                required: 'Meeting title is required.',
                maxLength: { value: 200, message: 'Title too long.' },
              })}
            />
            {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title.message}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Creating...' : 'Start Meeting'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateMeetingModal;
