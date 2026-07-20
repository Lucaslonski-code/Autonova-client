/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { forgotPasswordSchema, ForgotPasswordInput } from '../validators';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useNavigation } from '../contexts/NavigationContext';
import { Mail, ArrowLeft } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [isPending, setIsPending] = useState(false);
  
  const { forgotPassword } = useAuth();
  const { navigateTo } = useNavigation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setIsPending(true);
    try {
      await forgotPassword(data.email);
    } catch {
      // Handled in context
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <button
        onClick={() => navigateTo('login')}
        className="flex items-center gap-2 text-[11px] font-bold text-brand-text-muted hover:text-brand-primary transition-all font-mono uppercase w-fit"
      >
        <ArrowLeft size={12} />
        Voltar para o login
      </button>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-bold font-display tracking-wide text-brand-primary">
          Recupere sua senha
        </h2>
        <p className="text-xs text-brand-text-muted">
          Insira seu e-mail corporativo cadastrado. Enviaremos um link de redefinição de acesso.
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

        <Button type="submit" isLoading={isPending} size="md" className="mt-2 w-full">
          Enviar Instruções de Recuperação
        </Button>
      </form>
    </div>
  );
};
