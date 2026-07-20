/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * NOVA TELA (correção do achado A-07): gestão da entidade `Usuario`
 * (conta de acesso/login), distinta de `Profissional`. O backend expõe
 * apenas três operações para esta entidade — POST /usuario (criar, exige
 * admin), PUT /usuario/:id/promover-admin e PUT /usuario/:id/rebaixar-admin
 * (ambas exigem superadmin) — e NÃO expõe nenhuma rota de listagem ou
 * leitura de contas. Esta é uma limitação real do backend, que a interface
 * respeita explicitamente em vez de simular uma listagem que não existe.
 */

import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Alert } from '../components/Alert';
import { useToast } from '../contexts/ToastContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { accessAccountSchema, AccessAccountInput } from '../validators';
import { UserPlus, ShieldCheck, ShieldOff, Copy, Mail, Lock, User as UserIcon } from 'lucide-react';

export const AccessAccountsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { addToast } = useToast();

  const isSuperAdmin = currentUser?.role === 'superadmin';
  const isAdminOrAbove = currentUser?.role === 'admin' || isSuperAdmin;

  const [isCreating, setIsCreating] = useState(false);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const [targetId, setTargetId] = useState('');
  const [isPromoting, setIsPromoting] = useState(false);
  const [isDemoting, setIsDemoting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AccessAccountInput>({
    resolver: zodResolver(accessAccountSchema),
  });

  const handleCreate = async (data: AccessAccountInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla): guarda explícita
    // no início do handler, em vez de depender apenas do atributo
    // `disabled` do botão (que não impede um Enter/segundo submit disparado
    // antes da re-renderização do estado).
    if (isCreating) return;
    setIsCreating(true);
    try {
      const created = await api.createAccessAccount(data.name, data.email, data.password);
      setLastCreatedId(created._id);
      addToast('success', 'Conta criada', `A conta de ${data.name} foi criada com o papel padrão "user".`);
      reset();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível criar a conta de acesso.');
    } finally {
      setIsCreating(false);
    }
  };

  const handlePromote = async () => {
    if (!targetId || isPromoting) return;
    setIsPromoting(true);
    try {
      const result = await api.promoteToAdmin(targetId);
      addToast('success', 'Conta promovida', result.mensagem);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível promover a conta.');
    } finally {
      setIsPromoting(false);
    }
  };

  const handleDemote = async () => {
    if (!targetId || isDemoting) return;
    setIsDemoting(true);
    try {
      const result = await api.demoteFromAdmin(targetId);
      addToast('success', 'Conta rebaixada', result.mensagem);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível rebaixar a conta.');
    } finally {
      setIsDemoting(false);
    }
  };

  const copyId = () => {
    if (!lastCreatedId) return;
    navigator.clipboard?.writeText(lastCreatedId).catch(() => {});
    addToast('success', 'ID copiado', 'O ID da conta foi copiado para a área de transferência.');
  };

  if (!isAdminOrAbove) {
    return (
      <div className="flex flex-col gap-6 w-full animate-fade-in">
        <Alert variant="danger" title="Acesso restrito" description="Apenas administradores podem gerenciar contas de acesso." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Contas de Acesso</h1>
        <p className="text-xs text-brand-text-muted mt-0.5">Crie novas contas de login e gerencie permissões de administrador.</p>
      </div>

      <Alert
        variant="info"
        title="Limitação real do backend"
        description="O backend não expõe uma rota de listagem de contas — por isso não é possível exibir uma tabela com todas as contas existentes aqui. Guarde o ID exibido no momento da criação para promover ou rebaixar essa conta depois."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Criar Nova Conta</CardTitle>
              <CardDescription>Toda conta criada aqui começa com o papel padrão "Usuário" (sem acesso administrativo).</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="mt-4">
            <form onSubmit={handleSubmit(handleCreate)} className="flex flex-col gap-4">
              <Input
                {...register('name')}
                label="Nome completo"
                placeholder="ex: Maria Souza"
                leftIcon={<UserIcon size={16} />}
                error={errors.name?.message}
                disabled={isCreating}
              />
              <Input
                {...register('email')}
                label="E-mail de acesso"
                placeholder="maria@empresa.com"
                type="email"
                leftIcon={<Mail size={16} />}
                error={errors.email?.message}
                disabled={isCreating}
              />
              <Input
                {...register('password')}
                label="Senha provisória"
                placeholder="Mínimo de 6 caracteres"
                type="password"
                leftIcon={<Lock size={16} />}
                error={errors.password?.message}
                disabled={isCreating}
              />
              <Button type="submit" isLoading={isCreating} size="sm" leftIcon={<UserPlus size={14} />}>
                Criar Conta
              </Button>
            </form>

            {lastCreatedId && (
              <div className="mt-4 p-3 bg-brand-bg/60 border border-brand-border rounded-md flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] text-brand-text-muted uppercase font-mono font-bold">ID da conta criada</div>
                  <div className="text-xs font-mono text-brand-primary truncate">{lastCreatedId}</div>
                </div>
                <Button variant="outline" size="sm" className="h-8 w-8 p-0 shrink-0" onClick={copyId}>
                  <Copy size={13} />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Promover / Rebaixar Administrador</CardTitle>
              <CardDescription>
                {isSuperAdmin
                  ? 'Informe o ID de uma conta existente para alterar seu papel.'
                  : 'Apenas super administradores podem promover ou rebaixar contas.'}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="mt-4 flex flex-col gap-4">
            <Input
              label="ID da conta (usuarioId)"
              placeholder="ex: 64f1a2b3c4d5e6f7a8b9c0d1"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              disabled={!isSuperAdmin}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                leftIcon={<ShieldCheck size={14} />}
                onClick={handlePromote}
                isLoading={isPromoting}
                disabled={!isSuperAdmin || !targetId}
              >
                Promover a Admin
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                leftIcon={<ShieldOff size={14} />}
                onClick={handleDemote}
                isLoading={isDemoting}
                disabled={!isSuperAdmin || !targetId}
              >
                Rebaixar para User
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
