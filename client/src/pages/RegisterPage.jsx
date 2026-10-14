import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, 
  Mail, 
  Lock, 
  IdCard, 
  GraduationCap, 
  Briefcase, 
  ArrowRight, 
  ShieldCheck 
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const toast = useToast();

  const [role, setRole] = useState('student'); // 'student' | 'staff'

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    enrollment: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Switch role and clear role-dependent validation states
  const handleRoleChange = (newRole) => {
    if (newRole === role) return;
    setRole(newRole);
    setErrors({});
  };

  const validate = () => {
    const newErrors = {};

    // 1. Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    // 2. Email validation
    const email = formData.email.trim();
    const standardEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      newErrors.email = 'Email address is required';
    } else if (!standardEmailRegex.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    } else if (role === 'student') {
      // Student email MUST end with @ldce.ac.in
      if (!email.toLowerCase().endsWith('@ldce.ac.in')) {
        newErrors.email = 'Student email must be an official LDCE email ending with @ldce.ac.in';
      }
    }

    // 3. Enrollment Number validation (Student only)
    if (role === 'student') {
      const enrollment = formData.enrollment.trim();
      if (!enrollment) {
        newErrors.enrollment = 'Enrollment number is required for students';
      } else if (!/^[0-9a-zA-Z]{8,15}$/.test(enrollment)) {
        newErrors.enrollment = 'Enrollment number must be 8-15 alphanumeric characters (e.g. 210280107000)';
      }
    }

    // 4. Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // 5. Confirm Password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const result = await register({
        role,
        name: formData.name,
        email: formData.email,
        enrollment: role === 'student' ? formData.enrollment : null,
        enrollmentNumber: role === 'student' ? formData.enrollment : null,
        password: formData.password,
      });

      toast.success(
        `Welcome ${result.user.name}! Registered as ${role === 'student' ? 'Student' : 'Staff'}.`,
        'Account Registered'
      );
      navigate('/feed');
    } catch (err) {
      toast.error(err.message || 'Registration failed. Please check form details.', 'Registration Error');
      if (err.message && err.message.includes('already exists')) {
        setErrors((prev) => ({ ...prev, email: err.message }));
      } else if (err.message && err.message.includes('@ldce.ac.in')) {
        setErrors((prev) => ({ ...prev, email: err.message }));
      } else {
        setErrors((prev) => ({ ...prev, form: err.message }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-4 sm:py-8 space-y-4">
      {/* Registration Notice Box */}
      <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-ldce-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-slate-800">LDCE Institutional Registration:</strong> Student accounts require an official <span className="font-semibold text-slate-900">@ldce.ac.in</span> email address. Passwords are encrypted with industry-standard bcrypt hashing.
        </div>
      </div>

      <Card>
        <CardHeader className="text-center pb-3">
          <img
            src="/ldce-logo.png"
            alt="L.D. College of Engineering Logo"
            className="mx-auto w-16 h-16 object-contain rounded-full shadow-subtle mb-2.5 p-1 bg-white border border-slate-200"
          />
          <CardTitle className="text-xl">Create LDCE Account</CardTitle>
          <CardDescription>
            Join the Lost & Found network for L.D. College of Engineering.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-2">
          {/* Role Selector Segmented Tabs */}
          <div className="mb-5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 block mb-1.5">
              I am registering as:
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => handleRoleChange('student')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-all ${
                  role === 'student'
                    ? 'bg-white text-ldce-950 shadow-subtle border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-ldce-700" />
                <span>Student</span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('staff')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-all ${
                  role === 'staff'
                    ? 'bg-white text-ldce-950 shadow-subtle border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Briefcase className="w-4 h-4 text-ldce-700" />
                <span>Staff / Faculty</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              id="name"
              name="name"
              placeholder="e.g. Aryan Patel"
              icon={User}
              value={formData.name}
              onChange={handleChange('name')}
              error={errors.name}
              required
            />

            {/* Email Field with Dynamic Student / Staff Behavior */}
            <Input
              label={role === 'student' ? 'LDCE Student Email (@ldce.ac.in)' : 'Staff / Faculty Email'}
              type="email"
              id="email"
              name="email"
              placeholder={role === 'student' ? 'e.g. student@ldce.ac.in' : 'e.g. professor@ldce.ac.in or personal email'}
              icon={Mail}
              value={formData.email}
              onChange={handleChange('email')}
              helperText={
                role === 'student' 
                  ? 'Must be your official LDCE student email address ending with @ldce.ac.in' 
                  : 'Faculty and staff may use institutional or personal email addresses'
              }
              error={errors.email}
              required
            />

            {/* Enrollment Field - Student Only */}
            {role === 'student' && (
              <Input
                label="Enrollment Number"
                type="text"
                id="enrollment"
                name="enrollment"
                placeholder="e.g. 210280107000"
                icon={IdCard}
                value={formData.enrollment}
                onChange={handleChange('enrollment')}
                helperText="12-digit GTU / LDCE enrollment number"
                error={errors.enrollment}
                required
              />
            )}

            {/* Password Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Password"
                type="password"
                id="reg-password"
                name="password"
                placeholder="Create password"
                icon={Lock}
                value={formData.password}
                onChange={handleChange('password')}
                error={errors.password}
                required
              />

              <Input
                label="Confirm Password"
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Re-enter password"
                icon={Lock}
                value={formData.confirmPassword}
                onChange={handleChange('confirmPassword')}
                error={errors.confirmPassword}
                required
              />
            </div>

            <div className="text-[11px] text-slate-500 pt-0.5">
              Password requirement: minimum 6 characters.
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              Complete {role === 'student' ? 'Student' : 'Staff'} Registration
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-xs text-slate-600">
          <span>Already registered with LDCE?</span>
          <Link to="/login" className="ml-1.5 font-semibold text-ldce-800 hover:text-ldce-950 hover:underline inline-flex items-center gap-0.5">
            <span>Sign In</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default RegisterPage;
