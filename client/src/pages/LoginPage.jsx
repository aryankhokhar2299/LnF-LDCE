import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShieldCheck, CheckCircle2, HelpCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, user, logout } = useAuth();
  const toast = useToast();

  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const newErrors = {};
    const id = formData.identifier.trim();

    if (!id) {
      newErrors.identifier = 'Email or Enrollment Number is required';
    } else {
      // Check if it's an email or an enrollment number
      if (id.includes('@')) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(id)) {
          newErrors.identifier = 'Please enter a valid email address';
        }
      } else if (!/^[0-9a-zA-Z]{6,15}$/.test(id)) {
        newErrors.identifier = 'Enrollment number should be 6-15 alphanumeric characters';
      }
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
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
      const result = await login({
        identifier: formData.identifier,
        password: formData.password,
      });

      toast.success(
        `Signed in as ${result.user.name} (${result.user.role.toUpperCase()}).`,
        'Welcome Back'
      );
      navigate('/feed');
    } catch (err) {
      toast.error(err.message || 'Invalid credentials. Please verify your email/enrollment and password.', 'Sign In Failed');
      setErrors((prev) => ({ ...prev, form: err.message || 'Invalid credentials' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-4">
      {/* Campus Notice Box */}
      <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-ldce-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-slate-800">LDCE Campus Authentication:</strong> Secure authentication backed by MongoDB and JWT. Sign in with your registered college email or enrollment number.
        </div>
      </div>

      {isAuthenticated && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-xs text-emerald-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Currently signed in as <strong>{user?.name}</strong></span>
          </div>
          <button
            onClick={() => {
              logout();
              toast.info('Signed out of prototype session');
            }}
            className="text-xs text-emerald-800 underline hover:text-emerald-950 font-medium ml-2"
          >
            Sign out
          </button>
        </div>
      )}

      <Card>
        <CardHeader className="text-center pb-3">
          <img
            src="/ldce-logo.png"
            alt="L.D. College of Engineering Logo"
            className="mx-auto w-16 h-16 object-contain rounded-full shadow-subtle mb-2.5 p-1 bg-white border border-slate-200"
          />
          <CardTitle className="text-xl">Sign In to LnF LDCE</CardTitle>
          <CardDescription>
            Enter your college credentials to report lost items or view matches.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-2">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email or Enrollment Number"
              type="text"
              id="identifier"
              name="identifier"
              placeholder="e.g. 210280107000 or student@ldce.ac.in"
              icon={Mail}
              value={formData.identifier}
              onChange={handleChange('identifier')}
              error={errors.identifier}
              required
            />

            <Input
              label="Password"
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              icon={Lock}
              value={formData.password}
              onChange={handleChange('password')}
              error={errors.password}
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-[11px] text-slate-400">Min. 6 characters</span>
              <button
                type="button"
                onClick={() => setShowForgotNotice((prev) => !prev)}
                className="text-ldce-800 hover:text-ldce-950 font-medium hover:underline text-xs"
              >
                Forgot Password?
              </button>
            </div>

            {showForgotNotice && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900 flex items-start gap-2">
                <HelpCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  LDCE student and faculty credentials are tied to the institute directory. Contact your department student section or email <code>support@ldce.ac.in</code> for reset requests.
                </div>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              Sign In to Account
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-xs text-slate-600">
          <span>Don't have an account yet?</span>
          <Link to="/register" className="ml-1.5 font-semibold text-ldce-800 hover:text-ldce-950 hover:underline inline-flex items-center gap-0.5">
            <span>Create Account</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default LoginPage;
