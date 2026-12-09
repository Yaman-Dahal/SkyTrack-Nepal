import React from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plane, Mail, Lock, User, Eye, EyeOff, ArrowRight, Loader2, CheckCircle,
  AlertCircle, Shield, Globe, Building2, Phone, MapPin, Calendar, CreditCard,
  Settings, HelpCircle, MessageSquare, Star, Bell, Bookmark, Clock, X, DollarSign,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'react-hot-toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, register, isLoading } = useAuthStore();

  const [isLogin, setIsLogin] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);
  const [formData, setFormData] = React.useState({
    email: '',
    password: '',
    name: '',
    confirmPassword: '',
    rememberMe: false,
    acceptTerms: false,
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email address';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (!isLogin) {
      if (!formData.name) newErrors.name = 'Name is required';
      if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
      if (!formData.acceptTerms) newErrors.acceptTerms = 'You must accept the terms';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
        toast.success('Welcome back!');
        navigate('/journey');
      } else {
        await register({ email: formData.email, password: formData.password, name: formData.name });
        toast.success('Account created successfully!');
        navigate('/journey');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-950 to-sky-950 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-sky-500/10 via-transparent to-transparent" />
        <div className="relative z-10 flex flex-col justify-center px-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-sky-500/20 flex items-center justify-center">
              <Plane className="w-6 h-6 text-sky-400" />
            </div>
            <span className="text-2xl font-bold text-white">SKYTRACK NEPAL</span>
          </div>

          <h1 className="text-4xl font-bold text-white mb-4">
            {isLogin ? 'Welcome Back' : 'Join SKYTRACK'}
          </h1>
          <p className="text-lg text-slate-300 mb-8 max-w-md">
            {isLogin
              ? 'Sign in to access your saved flights, journeys, and personalized travel experience.'
              : 'Create an account to save flights, track journeys, and receive personalized notifications.'}
          </p>

          <div className="space-y-4">
            {[
              { icon: <Plane className="w-5 h-5" />, text: 'Track flights in real-time across Nepal' },
              { icon: <DollarSign className="w-5 h-5" />, text: 'Compare fares with transparent pricing' },
              { icon: <Bell className="w-5 h-5" />, text: 'Get notified about flight updates' },
              { icon: <MapPin className="w-5 h-5" />, text: 'Plan your arrival with ground transport' },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * i }}
                className="flex items-center gap-3 text-slate-300"
              >
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-400">
                  {item.icon}
                </div>
                <span>{item.text}</span>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800">
            <p className="text-sm text-slate-500">
              Nepal's premier passenger experience platform
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8 lg:hidden">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center">
                <Plane className="w-5 h-5 text-sky-400" />
              </div>
              <span className="text-xl font-bold text-white">SKYTRACK NEPAL</span>
            </div>
          </div>

          <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50">
            <CardHeader>
              <CardTitle className="text-white text-center">
                {isLogin ? 'Sign In' : 'Create Account'}
              </CardTitle>
              <p className="text-center text-slate-400 mt-2">
                {isLogin ? 'Enter your credentials to continue' : 'Fill in your details to get started'}
              </p>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                {!isLogin && (
                  <div>
                    <Label htmlFor="name" className="text-slate-300">Full Name</Label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="name"
                        type="text"
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        className="pl-10 bg-slate-800/50 border-slate-700/50"
                        placeholder="John Doe"
                      />
                    </div>
                    {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
                  </div>
                )}

                <div>
                  <Label htmlFor="email" className="text-slate-300">Email Address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      className="pl-10 bg-slate-800/50 border-slate-700/50"
                      placeholder="you@example.com"
                    />
                  </div>
                  {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <Label htmlFor="password" className="text-slate-300">Password</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={e => setFormData({ ...formData, password: e.target.value })}
                      className="pl-10 pr-10 bg-slate-800/50 border-slate-700/50"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
                </div>

                {!isLogin && (
                  <div>
                    <Label htmlFor="confirmPassword" className="text-slate-300">Confirm Password</Label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                        className="pl-10 bg-slate-800/50 border-slate-700/50"
                        placeholder="••••••••"
                      />
                    </div>
                    {errors.confirmPassword && <p className="text-xs text-red-400 mt-1">{errors.confirmPassword}</p>}
                  </div>
                )}

                {isLogin && (
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={formData.rememberMe}
                        onCheckedChange={checked => setFormData({ ...formData, rememberMe: checked as boolean })}
                      />
                      <span className="text-sm text-slate-300">Remember me</span>
                    </label>
                    <a href="#" className="text-sm text-sky-400 hover:underline">Forgot password?</a>
                  </div>
                )}

                {!isLogin && (
                  <div>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <Checkbox
                        checked={formData.acceptTerms}
                        onCheckedChange={checked => setFormData({ ...formData, acceptTerms: checked as boolean })}
                      />
                      <span className="text-sm text-slate-300">
                        I agree to the <a href="#" className="text-sky-400 hover:underline">Terms of Service</a> and <a href="#" className="text-sky-400 hover:underline">Privacy Policy</a>
                      </span>
                    </label>
                    {errors.acceptTerms && <p className="text-xs text-red-400 mt-1">{errors.acceptTerms}</p>}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={isLoading}
                  icon={isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
                >
                  {isLoading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-slate-400">
                  {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
                  <button
                    onClick={() => { setIsLogin(!isLogin); setErrors({}); }}
                    className="text-sky-400 hover:underline font-medium"
                  >
                    {isLogin ? 'Sign up' : 'Sign in'}
                  </button>
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-800">
                <div className="flex items-center justify-center gap-4 text-sm text-slate-500">
                  <a href="#" className="hover:text-slate-300">Privacy Policy</a>
                  <span>•</span>
                  <a href="#" className="hover:text-slate-300">Terms of Service</a>
                  <span>•</span>
                  <a href="#" className="hover:text-slate-300">Help</a>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}