import mongoose from 'mongoose';

export const ROLES = ['student', 'mentor', 'counsellor', 'admin'];
export const DEPARTMENTS = [
  'Computer Science',
  'Electronics',
  'Mechanical',
  'Business Studies',
  'Design',
];

const availabilitySchema = new mongoose.Schema(
  {
    days: { type: [Number], default: [1, 2, 3, 4, 5] }, // 0 = Sunday
    start: { type: String, default: '10:00' },
    end: { type: String, default: '16:00' },
    slotMinutes: { type: Number, default: 45 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    department: { type: String, enum: DEPARTMENTS },
    year: { type: Number, min: 1, max: 6 },
    title: { type: String, maxlength: 80 },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    availability: { type: availabilitySchema, default: undefined },
    active: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  { timestamps: true },
);

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    department: this.department,
    year: this.year,
    title: this.title,
    active: this.active,
  };
};

export const User = mongoose.model('User', userSchema);
