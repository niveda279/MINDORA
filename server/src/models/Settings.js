import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  role: { type: String, maxlength: 80 },
  phone: { type: String, required: true, maxlength: 40 },
  hours: { type: String, maxlength: 80 },
});

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'institution', unique: true },
    institutionName: { type: String, default: 'Mindora University' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    escalationHours: { type: Number, default: 48, min: 1, max: 336 },
    supportHoursText: {
      type: String,
      default: 'Counselling Centre staffed Monday to Friday, 9:00 to 17:00.',
    },
    emergencyNumber: { type: String, default: '112' },
    urgentContacts: { type: [contactSchema], default: [] },
  },
  { timestamps: true },
);

export const Settings = mongoose.model('Settings', settingsSchema);

export async function getSettings() {
  let s = await Settings.findOne({ key: 'institution' });
  if (!s) s = await Settings.create({ key: 'institution' });
  return s;
}
