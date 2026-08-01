/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Order, Product, Client, OrderItem } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Badge } from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';
import { Modal } from '../components/Modal';
import { useToast } from '../contexts/ToastContext';
import { TableSkeleton } from '../components/Skeleton';
import { Search, PlusCircle, FileEdit, Trash2, ShoppingCart, User, Clock, Trash, Plus } from 'lucide-react';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Form states
  const [selectedClientId, setSelectedClientId] = useState('');
  const [deliveryMinutes, setDeliveryMinutes] = useState(30);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'received' | 'preparing' | 'delivered' | 'canceled' | 'shipped'>('received');
  const [orderItems, setOrderItems] = useState<{ productId: string; quantity: number; priceUnit: number }[]>([]);

  const { addToast } = useToast();

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [ordersData, productsData, clientsData] = await Promise.all([
        api.getOrders().catch(() => []),
        api.getProducts().catch(() => []),
        api.getClients().catch(() => [])
      ]);
      setOrders(ordersData);
      setProducts(productsData.filter(p => p.status === 'active'));
      setClients(clientsData.filter(c => c.status === 'active'));
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao sincronizar dados operacionais de pedidos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingOrder(null);
    setSelectedClientId('');
    setDeliveryMinutes(30);
    setNotes('');
    setStatus('received');
    setOrderItems([]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (order: Order) => {
    setEditingOrder(order);
    setSelectedClientId(order.clientId);
    setDeliveryMinutes(order.deliveryEstimatedMinutes);
    setNotes(order.notes || '');
    setStatus(order.status);
    setOrderItems(order.items.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      priceUnit: item.priceUnit
    })));
    setIsModalOpen(true);
  };

  const handleAddItem = () => {
    setOrderItems([...orderItems, { productId: '', quantity: 1, priceUnit: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...orderItems];
    if (field === 'productId') {
      updated[index].productId = value;
      const prod = products.find(p => p.id === value);
      updated[index].priceUnit = prod ? prod.price : 0;
    } else if (field === 'quantity') {
      updated[index].quantity = Math.max(1, Number(value));
    } else if (field === 'priceUnit') {
      updated[index].priceUnit = Math.max(0, Number(value));
    }
    setOrderItems(updated);
  };

  const calculateTotalValue = () => {
    return orderItems.reduce((acc, item) => acc + (item.quantity * item.priceUnit), 0);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // CORREÇÃO (auditoria adversarial — submissão dupla): impede duplo
    // clique/duplo Enter gerando dois pedidos (ou duas atualizações)
    // idênticos.
    if (isSubmitting) return;
    if (!selectedClientId) {
      addToast('warning', 'Aviso', 'Selecione um cliente.');
      return;
    }
    if (orderItems.length === 0) {
      addToast('warning', 'Aviso', 'Adicione pelo menos um produto ao pedido.');
      return;
    }
    const hasEmptyProduct = orderItems.some(i => !i.productId);
    if (hasEmptyProduct) {
      addToast('warning', 'Aviso', 'Por favor, selecione um produto para todos os itens do pedido.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        clientId: selectedClientId,
        items: orderItems,
        deliveryEstimatedMinutes: deliveryMinutes,
        notes,
        status,
        // CORREÇÃO (achado M-05): pedidos criados manualmente pelo painel
        // administrativo devem ser marcados como 'painel', não 'gpt' — essa
        // origem é reservada para pedidos criados pelo agente de IA
        // (rota separada /api/gpt/pedidos).
        origin: 'painel'
      };

      if (editingOrder) {
        await api.updateOrder(editingOrder.id, payload);
        addToast('success', 'Pedido atualizado', 'As alterações do pedido foram persistidas.');
      } else {
        await api.createOrder(payload);
        addToast('success', 'Pedido gerado', 'O novo pedido foi gravado com sucesso.');
      }
      setIsModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível gravar o pedido.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!window.confirm('Deseja realmente cancelar ou excluir este pedido?')) return;
    try {
      await api.deleteOrder(id);
      addToast('success', 'Pedido excluído', 'O registro foi removido com sucesso.');
      await loadAllData();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao excluir pedido.');
    }
  };

  const getStatusBadge = (st: Order['status']) => {
    switch (st) {
      case 'received': return <Badge variant="info">Recebido</Badge>;
      case 'preparing': return <Badge variant="warning">Em Preparo</Badge>;
      case 'shipped': return <Badge variant="info">Saiu para Entrega</Badge>;
      case 'delivered': return <Badge variant="success">Entregue</Badge>;
      case 'canceled': return <Badge variant="secondary">Cancelado</Badge>;
      default: return <Badge variant="secondary">{st}</Badge>;
    }
  };

  const filteredOrders = orders.filter(o =>
    (o.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
    (o.notes || '').toLowerCase().includes(search.toLowerCase()) ||
    o.items.some(item => (item.productName || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-display">Pedidos</h1>
          <p className="text-sm text-brand-text-muted">Acompanhe e gerencie as vendas e entregas de produtos da sua empresa.</p>
        </div>
        <Button onClick={handleOpenCreateModal} className="flex items-center gap-2">
          <PlusCircle size={16} />
          Novo Pedido
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Painel de Vendas e Pedidos</CardTitle>
          <CardDescription>Visualize o status de preparação e entregas em andamento.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-brand-text-muted" />
              <Input
                placeholder="Pesquisar por cliente, produto ou observações..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {isLoading ? (
            <TableSkeleton cols={6} rows={3} />
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center mb-4">
                <ShoppingCart size={20} className="text-brand-text-muted" />
              </div>
              <h3 className="text-sm font-semibold text-white">Nenhum pedido cadastrado</h3>
              <p className="text-xs text-brand-text-muted mt-1 max-w-sm">Você ainda não recebeu ou registrou nenhum pedido de produto.</p>
              <Button onClick={handleOpenCreateModal} variant="outline" className="mt-4 flex items-center gap-2">
                <PlusCircle size={14} />
                Gerar primeiro pedido
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-brand-border">
              <Table>
                <THead>
                  <TR>
                    <TH>Cliente</TH>
                    <TH>Produtos Comprados</TH>
                    <TH>Total</TH>
                    <TH>Previsão</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Ações</TH>
                  </TR>
                </THead>
                <TBody>
                  {filteredOrders.map(order => (
                    <TR key={order.id}>
                      <TD>
                        <div>
                          <p className="text-xs font-semibold text-white flex items-center gap-1">
                            <User size={12} className="text-brand-text-muted" />
                            {order.clientName || 'Cliente desconhecido'}
                          </p>
                          <p className="text-[10px] text-brand-text-muted">{order.clientPhone || 'Sem telefone'}</p>
                        </div>
                      </TD>
                      <TD>
                        <div className="space-y-1">
                          {order.items.map((item, idx) => (
                            <p key={idx} className="text-[10px] text-brand-text-muted">
                              <span className="font-semibold text-white">{item.quantity}x</span> {item.productName || 'Produto'}
                            </p>
                          ))}
                        </div>
                      </TD>
                      <TD>
                        <p className="text-xs font-semibold text-white">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(order.totalValue)}
                        </p>
                      </TD>
                      <TD>
                        <div className="flex items-center gap-1 text-[10px] text-brand-text-muted">
                          <Clock size={11} />
                          {order.deliveryEstimatedMinutes} min
                        </div>
                      </TD>
                      <TD>
                        {getStatusBadge(order.status)}
                      </TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(order)}>
                            <FileEdit size={14} />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteOrder(order.id)} className="text-red-400 hover:text-red-300">
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingOrder ? 'Editar Pedido' : 'Adicionar Pedido'}>
        <form onSubmit={handleFormSubmit} className="space-y-4 font-sans text-xs">
          <div>
            <label className="block text-xs font-semibold text-brand-text-muted mb-1">Cliente</label>
            <Select
              value={selectedClientId}
              onChange={e => setSelectedClientId(e.target.value)}
              options={[
                { value: '', label: 'Selecione um cliente' },
                ...clients.map(client => ({
                  value: client.id,
                  label: client.name,
                })),
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-brand-text-muted mb-1">Previsão de Entrega (Minutos)</label>
              <Input type="number" value={deliveryMinutes} onChange={e => setDeliveryMinutes(Number(e.target.value))} min={0} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-text-muted mb-1">Status</label>
              <Select
                value={status}
                onChange={e => setStatus(e.target.value as typeof status)}
                options={[
                  { value: 'received', label: 'Recebido' },
                  { value: 'preparing', label: 'Preparando' },
                  { value: 'shipped', label: 'Enviado' },
                  { value: 'delivered', label: 'Entregue' },
                  { value: 'canceled', label: 'Cancelado' },
                ]}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-brand-text-muted">Itens do Pedido</label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddItem} className="h-7 text-[10px] flex items-center gap-1">
                <Plus size={10} /> Add Item
              </Button>
            </div>
            {orderItems.length === 0 ? (
              <p className="text-[10px] text-brand-text-muted italic py-2 text-center border border-dashed border-brand-border rounded">Nenhum produto adicionado. Clique em Add Item acima.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {orderItems.map((item, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <div className="flex-1">
                      <Select
                        value={item.productId}
                        onChange={e =>
                          handleItemChange(index, 'productId', e.target.value)
                        }
                        options={products.map(product => ({
                          value: product.id,
                          label: product.name,
                        }))}
                      />
                    </div>
                    <div className="w-16">
                      <Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} min={1} placeholder="Qtd" />
                    </div>
                    <div className="w-24">
                      <Input type="number" value={item.priceUnit} onChange={e => handleItemChange(index, 'priceUnit', e.target.value)} step="0.01" placeholder="R$ Unit" />
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveItem(index)} className="text-red-400 hover:text-red-300">
                      <Trash size={12} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-brand-border/40 flex justify-between items-center">
            <span className="text-brand-text-muted font-medium">Valor Total Estimado:</span>
            <span className="text-sm font-bold text-white">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(calculateTotalValue())}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-text-muted mb-1">Observações / Notas</label>
            <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Instruções de entrega, embalagem de presente, etc." />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-brand-border/40">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>Cancelar</Button>
            <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>Salvar Pedido</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
