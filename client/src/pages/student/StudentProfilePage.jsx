import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  GlassCard,
  Input,
  Select,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { teacherProfile } from '../../config/teacherProfile';
import { api, getErrorMessage, resolveAssetUrl } from '../../services/api';
import { generateStudentIdCardPdf } from '../../utils/idCardPdf';
import { getFadeUpItem, getStaggerContainer } from '../../utils/studentMotion';

const indianMobileRegex = /^[6-9]\d{9}$/;

const editProfileSchema = z.object({
  dob: z
    .string()
    .min(1, 'Date of birth is required.')
    .refine((val) => {
      const d = new Date(val);
      return !Number.isNaN(d.getTime()) && d < new Date() && d.getFullYear() >= 1995;
    }, 'Please enter a valid date of birth.'),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Please select gender.' }),
  }),
  schoolName: z.string().trim().min(2, 'School name is required.').max(150),
  motherName: z.string().trim().max(100).optional().default(''),
  mobile: z
    .string()
    .trim()
    .regex(indianMobileRegex, 'Enter a valid 10-digit Indian mobile number.'),
  altMobile: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => val === '' || indianMobileRegex.test(val),
      'Enter a valid 10-digit Indian mobile number.'
    ),
  address: z.string().trim().min(5, 'Complete residential address is required.').max(400),
});

function formatDate(dateVal) {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function toInputDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

const LOCKED_TOOLTIP = 'Contact your teacher to change this';

export default function StudentProfilePage() {
  const { user, setUser } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [isEditing, setIsEditing] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const form = useForm({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      dob: '',
      gender: 'Male',
      schoolName: '',
      motherName: '',
      mobile: '',
      altMobile: '',
      address: '',
    },
  });

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  if (!user) return null;

  const isApproved = user.status === 'approved';
  const containerVariants = getStaggerContainer(prefersReducedMotion, 0.05);
  const itemVariants = getFadeUpItem(prefersReducedMotion, 14);
  const maxDob = new Date().toISOString().split('T')[0];

  const startEditing = () => {
    form.reset({
      dob: toInputDate(user.dob),
      gender: user.gender || 'Male',
      schoolName: user.schoolName || '',
      motherName: user.motherName || '',
      mobile: user.mobile || '',
      altMobile: user.altMobile || '',
      address: user.address || '',
    });
    setPhotoFile(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview('');
    }
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setPhotoFile(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview('');
    }
    form.clearErrors();
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast.error('Only JPG, PNG, or WEBP images are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Profile photo must be 2MB or smaller.');
      return;
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (values) => {
    let latestUser = user;
    let photoUploaded = false;

    try {
      if (photoFile) {
        const fd = new FormData();
        fd.append('photo', photoFile);
        const photoRes = await api.post('/student/profile-photo', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        latestUser = photoRes.data?.data?.user || latestUser;
        photoUploaded = true;
        setUser(latestUser);
      }

      const res = await api.patch('/student/profile', {
        dob: values.dob,
        gender: values.gender,
        schoolName: values.schoolName,
        motherName: values.motherName || '',
        mobile: values.mobile,
        altMobile: values.altMobile || '',
        address: values.address,
      });

      latestUser = res.data?.data?.user || latestUser;
      setUser(latestUser);
      toast.success('Profile updated successfully!');
      cancelEditing();
    } catch (error) {
      const fallbackMsg = photoUploaded
        ? 'Photo saved, but profile details could not be updated.'
        : 'Could not update profile.';
      toast.error(getErrorMessage(error, fallbackMsg));
    }
  };

  const handleDownloadIdCard = async () => {
    if (!isApproved) {
      toast.error('ID card is available only for approved students.');
      return;
    }
    setGeneratingPdf(true);
    try {
      await generateStudentIdCardPdf(user);
      toast.success('Digital ID Card downloaded!');
    } catch (err) {
      console.error('ID card generation failed:', err);
      toast.error('Could not generate ID card PDF. Please try again.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const currentAvatarSrc = photoPreview
    ? photoPreview
    : user.profilePhotoUrl
    ? resolveAssetUrl(user.profilePhotoUrl)
    : undefined;

  const profileRows = [
    { label: 'Full Name', value: user.name, icon: User, locked: true },
    { label: 'Class', value: `Class ${user.class}`, icon: GraduationCap, locked: true },
    { label: 'Date of Birth', value: formatDate(user.dob), icon: Calendar, locked: false },
    { label: 'Gender', value: user.gender, icon: User, locked: false },
    { label: 'School Name', value: user.schoolName, icon: Building2, locked: false },
    { label: "Father's Name", value: user.fatherName, icon: Users, locked: true },
    {
      label: "Mother's Name",
      value: user.motherName || 'Not provided',
      icon: Users,
      locked: false,
      empty: !user.motherName,
    },
    { label: 'Mobile Number', value: user.mobile, icon: Phone, locked: false },
    {
      label: 'Alternate Mobile',
      value: user.altMobile || 'Not provided',
      icon: Phone,
      locked: false,
      empty: !user.altMobile,
    },
    { label: 'Email Address', value: user.email, icon: Mail, locked: true },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Top Profile Hero Banner */}
      <motion.div variants={itemVariants}>
        <GlassCard strong rounded="3xl" padding="p-6 sm:p-8" className="student-glass-hover">
          <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative shrink-0">
                <div className="student-avatar-glow rounded-full">
                  <Avatar
                    name={user.name}
                    src={currentAvatarSrc}
                    size="xl"
                    className="h-24 w-24 text-2xl sm:h-28 sm:w-28 sm:text-3xl"
                  />
                </div>
                {isEditing && (
                  <label
                    title="Upload profile photo (max 2MB)"
                    className="absolute bottom-0 right-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-md transition-transform hover:scale-105 hover:bg-blue-700"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <Badge variant="approved" icon={CheckCircle2}>
                    Approved
                  </Badge>
                  <Badge variant="primary">Class {user.class}</Badge>
                </div>
                <h1 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
                  {user.name}
                </h1>
                <p className="text-sm text-slate-600">
                  Student at Sahitya Bhavan &middot; Mentored by {teacherProfile.name}
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <Button
                variant="outline"
                size="md"
                icon={Download}
                loading={generatingPdf}
                disabled={!isApproved}
                onClick={handleDownloadIdCard}
              >
                Download ID Card
              </Button>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Admission Details Grid (Read Only / Inline Edit) */}
      <motion.section variants={itemVariants} aria-labelledby="my-profile-heading">
        <GlassCard strong rounded="3xl" padding="p-5 sm:p-7" className="student-glass-hover">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="my-profile-heading" className="text-lg font-bold text-slate-800 sm:text-xl">
                Student Profile
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Your verified admission details (approved on{' '}
                {formatDate(user.approvedAt || user.updatedAt)}).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={isEditing ? 'pending' : 'neutral'} dot={isEditing}>
                {isEditing ? 'Editing' : 'Read Only'}
              </Badge>
              {!isEditing && (
                <Button variant="outline" size="sm" icon={Edit3} onClick={startEditing}>
                  Edit Profile
                </Button>
              )}
            </div>
          </div>

          {!isEditing ? (
            <motion.div
              key="view-grid"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {profileRows.map((row) => {
                const Icon = row.icon;
                const isEmpty = row.empty || row.value === '—';
                return (
                  <motion.div
                    key={row.label}
                    variants={itemVariants}
                    className="student-tile-hover rounded-2xl border border-white/75 bg-white/65 p-3.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {row.label}
                      </p>
                      {row.locked && (
                        <span
                          title={LOCKED_TOOLTIP}
                          aria-label={LOCKED_TOOLTIP}
                          className="text-slate-400"
                        >
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-1.5 flex items-center gap-2 text-sm font-semibold break-words ${
                        isEmpty ? 'italic text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-blue-500" aria-hidden="true" />
                      <span className="min-w-0 break-words">{row.value}</span>
                    </p>
                  </motion.div>
                );
              })}

              <motion.div
                variants={itemVariants}
                className="student-tile-hover rounded-2xl border border-white/75 bg-white/65 p-3.5 shadow-sm sm:col-span-2 lg:col-span-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Residential Address
                </p>
                <p
                  className={`mt-1.5 flex items-start gap-2 text-sm font-semibold ${
                    user.address ? 'text-slate-800' : 'italic text-slate-400'
                  }`}
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" aria-hidden="true" />
                  <span>{user.address || 'Not provided'}</span>
                </p>
              </motion.div>
            </motion.div>
          ) : (
            <motion.form
              key="edit-grid"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              onSubmit={form.handleSubmit(handleSaveProfile)}
              className="space-y-4"
              noValidate
            >
              {/* Photo upload strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/55 px-4 py-3">
                <div className="text-xs text-slate-600">
                  <p className="font-bold text-slate-800">Profile Photo</p>
                  <p>JPG, PNG, or WEBP (max 2MB).{photoFile ? ` Selected: ${photoFile.name}` : ''}</p>
                </div>
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                  <Camera className="h-4 w-4" />
                  Change Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelect}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {/* Locked Fields */}
                {[
                  { label: 'Full Name', value: user.name },
                  { label: 'Class', value: `Class ${user.class}` },
                  { label: "Father's Name", value: user.fatherName },
                  { label: 'Email Address', value: user.email },
                ].map((lockedField) => (
                  <div
                    key={lockedField.label}
                    title={LOCKED_TOOLTIP}
                    className="rounded-2xl border border-slate-200/70 bg-slate-100/70 p-3.5 opacity-85"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {lockedField.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Locked
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-700 break-words">
                      {lockedField.value}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">{LOCKED_TOOLTIP}</p>
                  </div>
                ))}

                {/* Editable Fields */}
                <Input
                  label="Date of Birth"
                  type="date"
                  max={maxDob}
                  error={form.formState.errors.dob?.message}
                  {...form.register('dob')}
                />
                <Select
                  label="Gender"
                  options={[
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Other', label: 'Other' },
                  ]}
                  error={form.formState.errors.gender?.message}
                  {...form.register('gender')}
                />
                <Input
                  label="School Name"
                  required
                  error={form.formState.errors.schoolName?.message}
                  {...form.register('schoolName')}
                />
                <Input
                  label="Mother's Name"
                  placeholder="Optional"
                  error={form.formState.errors.motherName?.message}
                  {...form.register('motherName')}
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  error={form.formState.errors.mobile?.message}
                  {...form.register('mobile')}
                />
                <Input
                  label="Alternate Mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="Optional"
                  error={form.formState.errors.altMobile?.message}
                  {...form.register('altMobile')}
                />

                <div className="sm:col-span-2 lg:col-span-3">
                  <Textarea
                    label="Residential Address"
                    rows={3}
                    required
                    error={form.formState.errors.address?.message}
                    {...form.register('address')}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  icon={X}
                  disabled={form.formState.isSubmitting}
                  onClick={cancelEditing}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  icon={Save}
                  loading={form.formState.isSubmitting}
                >
                  Save Changes
                </Button>
              </div>
            </motion.form>
          )}
        </GlassCard>
      </motion.section>
    </motion.div>
  );
}