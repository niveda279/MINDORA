import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    counsellor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    supportCase: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportCase' },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    mode: { type: String, enum: ['in-person', 'video', 'phone'], default: 'in-person' },
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'completed', 'cancelled', 'no-show'],
      default: 'requested',
    },
    studentNote: { type: String, maxlength: 500 },
    cancelledBy: String,
  },
  { timestamps: true },
);

export const Appointment = mongoose.model('Appointment', appointmentSchema);
