/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CORREÇÃO DO ACHADO C-03: a implementação anterior chamava
 * `api.updateUser(currentUser.id, data)` — que executa PUT /profissional/:id
 * usando o ID de um documento `Usuario` (retornado por /signin), uma
 * coleção diferente e sem relação com `Profissional`. Isso resultava em
 * 404 sistemático. O backend NÃO expõe nenhuma rota para o usuário
 * autenticado editar seu próprio registro `Usuario` (usuarioRoutes.js só
 * tem criação por admin e promoção/rebaixamento de papel). Por não haver
 * contrato de backend para essa funcionalidade, esta tela passou a ser
 * somente leitura, exibindo os dados reais da sessão (nome/e-mail/papel)
 * em vez de um formulário que nunca poderia salvar de fato.
 */

import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/Card';
import { Button } from '../components/Button';
import { Alert } from '../components/Alert';
import { useToast } from '../contexts/ToastContext';
import { api } from '../services/api';
import { Shield, Key, Mail, Building2 } from 'lucide-react';

const ROLE_LABELS: Record<string, string> = {
  user: 'Usuário',
  admin: 'Administrador',
  superadmin: 'Super Administrador',
};

export const ProfilePage: React.FC = () => {
  const { currentUser } = useAuth();
  const { addToast } = useToast();

  const handleResetPassword = async () => {
    if (!currentUser?.email) return;
    try {
      await api.esqueciSenha(currentUser.email);
      addToast('success', 'E-mail enviado', 'Se o endereço estiver cadastrado, enviaremos um link de redefinição.');
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível solicitar a redefinição de senha.');
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-brand-primary font-display tracking-tight">Meu Perfil</h1>
        <p className="text-xs text-brand-text-muted mt-0.5">Dados da sua conta de acesso.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="flex flex-col gap-4 lg:col-span-1">
          <Card className="text-center flex flex-col items-center py-8">
            <div className="w-16 h-16 rounded-full bg-brand-border flex items-center justify-center font-extrabold text-xl text-brand-primary border border-brand-border/40 font-display shadow-lg mb-4">
              {currentUser?.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
            </div>
            <h3 className="font-bold text-brand-primary text-base font-display">{currentUser?.name}</h3>
            <span className="text-xs text-brand-text-muted font-mono uppercase tracking-wider font-semibold mt-1 bg-brand-border/40 px-2 py-0.5 rounded">
              {ROLE_LABELS[currentUser?.role || 'user']}
            </span>

            <div className="w-full border-t border-brand-border/40 mt-6 pt-5 flex flex-col gap-3 text-left px-4 text-xs text-brand-text-muted">
              <div className="flex items-center gap-2.5">
                <Mail size={13} />
                <span>{currentUser?.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Building2 size={13} />
                <span className="font-mono">{currentUser?.empresaId}</span>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-6">
          <Alert
            variant="info"
            title="Edição de perfil indisponível"
            description="O backend não expõe uma rota para o usuário autenticado alterar seu próprio nome, e-mail ou telefone. Para atualizar esses dados, peça a um administrador com acesso à base de dados."
          />

          <Card>
            <CardHeader className="border-b-0 pb-0 mb-3">
              <CardTitle className="text-xs uppercase font-mono tracking-wider font-bold text-brand-text-muted">Nível de Acesso</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-xs text-brand-text-muted leading-relaxed">
              <div className="flex gap-2 items-start">
                <Shield size={14} className="text-brand-primary mt-0.5 shrink-0" />
                <span>
                  {currentUser?.role === 'superadmin' && 'Super administrador: pode criar contas, promover e rebaixar administradores.'}
                  {currentUser?.role === 'admin' && 'Administrador: pode criar novas contas de acesso e gerenciar cadastros operacionais.'}
                  {currentUser?.role === 'user' && 'Usuário padrão: acesso operacional sem permissões administrativas.'}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-950/10">
            <CardHeader>
              <div className="flex items-center gap-2.5 text-brand-primary">
                <Key size={16} className="text-brand-text-muted" />
                <CardTitle>Segurança de Acesso</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="mt-2.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <p className="text-xs text-brand-text-muted leading-relaxed max-w-md">
                Para alterar sua senha, solicite um link de redefinição por e-mail.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={handleResetPassword}
              >
                Enviar link de redefinição
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
