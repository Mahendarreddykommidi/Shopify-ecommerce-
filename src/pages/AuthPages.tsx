import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ArrowLeft, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STUDIO_ASSETS } from '../data/themesAndDemo';
import { SmartImage } from '../components/SmartImage';

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/password sign-in is not yet enabled in Firebase Console. Enable it under Authentication → Sign-in method, or use Continue with Google above.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing.';
  }
  if (code === 'auth/weak-password') {
    return 'Choose a password with at least 6 characters.';
  }
  return err instanceof Error ? err.message : 'Authentication failed.';
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-base text-[#111315]">
            <span className="w-7 h-7 rounded-lg bg-[#0F6B4B] text-white flex items-center justify-center">
              <Store className="w-3.5 h-3.5" />
            </span>
            Kestrel
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6470] hover:text-[#111315]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </Link>
        </div>

        <div className="w-full max-w-[400px] mx-auto my-12">
          <h1 className="text-2xl font-bold tracking-tight text-[#111315] mb-1.5">{title}</h1>
          <p className="text-sm text-[#5C6470] mb-7">{subtitle}</p>
          {children}
        </div>

        <p className="text-xs text-[#6B7280] text-center lg:text-left">
          Multi-tenant merchant workspace · Isolated store data
        </p>
      </div>

      <div className="hidden lg:block lg:col-span-6 relative bg-[#111315] overflow-hidden">
        <SmartImage
          src={STUDIO_ASSETS.fashionHero}
          alt="Kestrel storefront showcase"
          className="w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-12">
          <div className="text-white max-w-md">
            <p className="font-store-serif text-3xl leading-snug mb-3">
              Design the storefront your catalog deserves.
            </p>
            <p className="text-sm text-white/80">
              Manage inventory, customize layouts, fulfill orders, and track analytics from one unified dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function LoginPage() {
  const { signInWithGoogle, signInWithEmail, refreshStores } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  const afterAuth = async () => {
    const list = await refreshStores();
    navigate(list.length > 0 ? '/dashboard' : '/onboarding', { replace: true });
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
      toast.success('Signed in');
      await afterAuth();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await signInWithEmail(values.email, values.password);
      toast.success('Welcome back');
      await afterAuth();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in to Kestrel" subtitle="Access your merchant dashboard and storefronts.">
      <button
        type="button"
        disabled={busy}
        onClick={handleGoogle}
        className="w-full py-2.5 px-4 text-sm font-medium bg-[#111315] text-white rounded-lg hover:bg-[#262A30] disabled:opacity-60 transition-colors cursor-pointer"
      >
        {busy ? 'Signing in...' : 'Continue with Google'}
      </button>

      <div className="flex items-center gap-3 my-6 text-xs text-[#6B7280]">
        <div className="flex-1 h-px bg-[#E5E7EB]" />
        <span>or email</span>
        <div className="flex-1 h-px bg-[#E5E7EB]" />
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Email</label>
          <input
            type="email"
            {...register('email')}
            placeholder="you@brand.com"
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
          />
          {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-[#3F4650]">Password</label>
            <Link to="/forgot-password" className="text-xs font-medium text-[#0F6B4B] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            {...register('password')}
            placeholder="••••••••"
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
          />
          {errors.password && <p className="text-xs text-[#B91C1C] mt-1">{errors.password.message}</p>}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 px-4 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 transition-colors cursor-pointer"
        >
          Sign in with email
        </button>
      </form>

      <p className="mt-6 text-xs text-[#5C6470] text-center">
        New to Kestrel?{' '}
        <Link to="/signup" className="font-medium text-[#0F6B4B] hover:underline">
          Create a merchant account
        </Link>
      </p>
    </AuthShell>
  );
}

const signupSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function SignupPage() {
  const { signInWithGoogle, signUpWithEmail, refreshStores } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof signupSchema>>({ resolver: zodResolver(signupSchema) });

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
      const list = await refreshStores();
      navigate(list.length > 0 ? '/dashboard' : '/onboarding', { replace: true });
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (values: z.infer<typeof signupSchema>) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await signUpWithEmail(values.name, values.email, values.password);
      toast.success('Account created');
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your merchant account"
      subtitle="After signing up, you will configure and launch your first online store."
    >
      <button
        type="button"
        disabled={busy}
        onClick={handleGoogle}
        className="w-full py-2.5 px-4 text-sm font-medium bg-[#111315] text-white rounded-lg hover:bg-[#262A30] disabled:opacity-60 transition-colors cursor-pointer"
      >
        {busy ? 'Connecting...' : 'Continue with Google'}
      </button>

      <div className="flex items-center gap-3 my-6 text-xs text-[#6B7280]">
        <div className="flex-1 h-px bg-[#E5E7EB]" />
        <span>or email</span>
        <div className="flex-1 h-px bg-[#E5E7EB]" />
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Full name</label>
          <input
            type="text"
            {...register('name')}
            placeholder="Alex Rivera"
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
          />
          {errors.name && <p className="text-xs text-[#B91C1C] mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Email</label>
          <input
            type="email"
            {...register('email')}
            placeholder="you@brand.com"
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
          />
          {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Password</label>
          <input
            type="password"
            {...register('password')}
            placeholder="At least 6 characters"
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
          />
          {errors.password && <p className="text-xs text-[#B91C1C] mt-1">{errors.password.message}</p>}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 px-4 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 transition-colors cursor-pointer"
        >
          Create account
        </button>
      </form>

      <p className="mt-6 text-xs text-[#5C6470] text-center">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#0F6B4B] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (values: z.infer<typeof forgotSchema>) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await requestPasswordReset(values.email);
      setSent(true);
      toast.success('Reset link sent if an account exists');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email to receive a password reset link.">
      {sent ? (
        <div className="p-5 rounded-xl bg-[#ECF6F1] border border-[#BBDFCE] text-sm text-[#0B563C]">
          Check your inbox for a password reset link. Once updated, return to sign in.
          <div className="mt-4">
            <Link to="/login" className="font-medium underline">
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Email</label>
            <input
              type="email"
              {...register('email')}
              placeholder="you@brand.com"
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
            />
            {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {busy ? 'Sending...' : 'Send reset email'}
          </button>
          <p className="text-xs text-center text-[#5C6470] pt-2">
            <Link to="/login" className="font-medium text-[#0F6B4B] hover:underline">
              Return to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
