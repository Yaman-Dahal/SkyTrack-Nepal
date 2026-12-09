import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export const LoginPage: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const { register, handleSubmit } = useForm();

  const onSubmit = async (data: { email: string; password: string }) => {
    setError(null);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const { token } = await response.json();
        localStorage.setItem("auth_token", token);
        navigate("/dashboard");
      } else {
        const err = await response.json();
        setError(err.detail || "Login failed");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white/5 backdrop-blur-md rounded-xl p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold text-white mb-6">VEYLQUANTA</h2>

        {error && (
          <div className="bg-red-500/20 border-red-500/20 rounded-lg p-4 text-red-400 mb-6">
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            placeholder="Email address"
            type="email"
            {...register("email", { required: "Email is required" })}
            required
          />
          <Input
            placeholder="Password"
            type="password"
            {...register("password", { required: "Password is required" })}
            required
          />

          <Button type="submit" className="w-full">
            Sign In
          </Button>
        </form>

        <p className="text-sm text-white/50 mt-4">New user? <a href="#" className="text-violet-400 hover:text-violet-300" onClick={() => navigate("/register")}>Register</a></p>
      </div>
    </div>
  );
};
