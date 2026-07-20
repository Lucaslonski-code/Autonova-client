/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { loginSchema, LoginInput } from '../validators';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useNavigation } from '../contexts/NavigationContext';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  
  const { login } = useAuth();
  const { navigateTo } = useNavigation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'carlos.alberto@autonova.com',
      password: 'password123',
    }
  });

  const onSubmit = async (data: LoginInput) => {
    setIsPending(true);
    try {
      await login(data.email, data.password);
    } catch {
      // Error is handled inside context via Toast
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-bold font-display tracking-wide text-brand-primary">
          Acesse sua conta
        </h2>
        <p className="text-xs text-brand-text-muted">
          Bem-vindo de volta! Insira suas credenciais corporativas.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          {...register('email')}
          label="E-mail profissional"
          placeholder="exemplo@empresa.com"
          type="email"
          leftIcon={<Mail size={16} />}
          error={errors.email?.message}
          disabled={isPending}
        />

        <div className="relative">
          <Input
            {...register('password')}
            label="Senha de acesso"
            placeholder="••••••••"
            type={showPassword ? 'text' : 'password'}
            leftIcon={<Lock size={16} />}
            error={errors.password?.message}
            disabled={isPending}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-brand-text-muted hover:text-brand-primary p-0.5 focus:outline-none"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => navigateTo('forgot-password')}
            className="text-[11px] font-semibold text-brand-text-muted hover:text-brand-primary transition-all font-mono uppercase"
          >
            Esqueceu sua senha?
          </button>
        </div>

        <Button type="submit" isLoading={isPending} size="md" className="mt-2 w-full">
          Entrar no Painel
        </Button>
      </form>

      <div className="border-t border-brand-border/60 pt-4 flex flex-col items-center gap-1">
        <span className="text-[11px] text-brand-text-muted">Não possui uma conta corporativa?</span>
        <button
          onClick={() => navigateTo('register')}
          className="text-xs font-bold text-brand-primary hover:underline hover:text-brand-primary-hover font-display mt-0.5"
        >
          Registrar Empresa na AutoNova
        </button>
      </div>
    </div>
  );
};
