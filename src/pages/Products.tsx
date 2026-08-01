/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Product } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Badge } from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';
import { Modal } from '../components/Modal';
import { useToast } from '../contexts/ToastContext';
import { TableSkeleton } from '../components/Skeleton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../utils/resolver';
import { productSchema, ProductInput } from '../validators';
import { Search, PlusCircle, FileEdit, Trash2, Package, Tag, CheckCircle2, ShoppingBag } from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const { addToast } = useToast();

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const data = await api.getProducts();
      setProducts(data);
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Falha ao carregar o catálogo de produtos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
  });

  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    reset({
      name: '',
      description: '',
      category: 'Geral',
      price: 10.00,
      highlight: false,
      status: 'active',
      imageUrl: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setValue('name', prod.name);
    setValue('description', prod.description);
    setValue('category', prod.category);
    setValue('price', prod.price);
    setValue('highlight', prod.highlight);
    setValue('status', prod.status);
    setValue('imageUrl', prod.imageUrl || '');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (data: ProductInput) => {
    // CORREÇÃO (auditoria adversarial — submissão dupla)
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, data);
        addToast('success', 'Produto atualizado', `As alterações de ${data.name} foram salvas.`);
      } else {
        await api.createProduct(data);
        addToast('success', 'Produto adicionado', `${data.name} foi gravado com sucesso.`);
      }
      setIsModalOpen(false);
      await loadProducts();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível gravar o produto.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o produto ${name}?`)) return;
    try {
      await api.deleteProduct(id);
      addToast('success', 'Produto removido', 'O item foi retirado do catálogo.');
      await loadProducts();
    } catch (err: any) {
      addToast('error', 'Erro', err.message || 'Não foi possível excluir o produto.');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.category.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-display">Produtos</h1>
          <p className="text-sm text-brand-text-muted">Gerencie o portfólio de produtos e itens de venda do seu estabelecimento.</p>
        </div>
        <Button onClick={handleOpenCreateModal} className="flex items-center gap-2">
          <PlusCircle size={16} />
          Adicionar Produto
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catálogo de Produtos</CardTitle>
          <CardDescription>Consulte, edite ou remova produtos cadastrados na sua empresa.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-brand-text-muted" />
              <Input
                placeholder="Pesquisar por nome, categoria ou descrição..."
                value={search}
                onChange={e => setSearch(p => e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {isLoading ? (
            <TableSkeleton cols={5} rows={3} />
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center mb-4">
                <Package size={20} className="text-brand-text-muted" />
              </div>
              <h3 className="text-sm font-semibold text-white">Nenhum produto cadastrado</h3>
              <p className="text-xs text-brand-text-muted mt-1 max-w-sm">Você ainda não inseriu produtos para comercialização ou venda casada.</p>
              <Button onClick={handleOpenCreateModal} variant="outline" className="mt-4 flex items-center gap-2">
                <PlusCircle size={14} />
                Adicionar primeiro produto
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-brand-border">
              <Table>
                <THead>
                  <TR>
                    <TH>Produto</TH>
                    <TH>Categoria</TH>
                    <TH>Preço</TH>
                    <TH>Destaque</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Ações</TH>
                  </TR>
                </THead>
                <TBody>
                  {filteredProducts.map(prod => (
                    <TR key={prod.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-brand-surface border border-brand-border flex items-center justify-center shrink-0">
                            {prod.imageUrl ? (
                              <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover rounded" referrerPolicy="no-referrer" />
                            ) : (
                              <ShoppingBag size={14} className="text-brand-text-muted" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white">{prod.name}</p>
                            <p className="text-[10px] text-brand-text-muted max-w-xs truncate">{prod.description || 'Sem descrição'}</p>
                          </div>
                        </div>
                      </TD>
                      <TD>
                        <div className="flex items-center gap-1.5 text-xs text-brand-text-muted">
                          <Tag size={12} />
                          {prod.category}
                        </div>
                      </TD>
                      <TD>
                        <p className="text-xs font-semibold text-white">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(prod.price)}
                        </p>
                      </TD>
                      <TD>
                        {prod.highlight ? (
                          <Badge variant="success">Sim</Badge>
                        ) : (
                          <Badge variant="secondary">Não</Badge>
                        )}
                      </TD>
                      <TD>
                        <Badge variant={prod.status === 'active' ? 'success' : 'secondary'}>
                          {prod.status === 'active' ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(prod)}>
                            <FileEdit size={14} />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteProduct(prod.id, prod.name)} className="text-red-400 hover:text-red-300">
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProduct ? 'Editar Produto' : 'Adicionar Produto'}>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 font-sans text-xs">
          <div>
            <label className="block text-xs font-semibold text-brand-text-muted mb-1">Nome do Produto</label>
            <Input {...register('name')} placeholder="Ex: Cera Modeladora Matte" />
            {errors.name && <p className="text-red-400 text-[10px] mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-text-muted mb-1">Descrição</label>
            <Input {...register('description')} placeholder="Ex: Cera de fixação forte com efeito opaco." />
            {errors.description && <p className="text-red-400 text-[10px] mt-1">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-brand-text-muted mb-1">Categoria</label>
              <Input {...register('category')} placeholder="Ex: Cabelo, Acessório" />
              {errors.category && <p className="text-red-400 text-[10px] mt-1">{errors.category.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-text-muted mb-1">Preço (R$)</label>
              <Input type="number" step="0.01" {...register('price')} placeholder="0.00" />
              {errors.price && <p className="text-red-400 text-[10px] mt-1">{errors.price.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-text-muted mb-1">URL da Imagem</label>
            <Input {...register('imageUrl')} placeholder="https://exemplo.com/imagem.png" />
            {errors.imageUrl && <p className="text-red-400 text-[10px] mt-1">{errors.imageUrl.message}</p>}
          </div>

          <div className="flex gap-6 py-2 border-y border-brand-border/40">
            <div className="flex items-center gap-2">
              <input type="checkbox" id="highlight" {...register('highlight')} className="rounded bg-brand-surface border-brand-border text-brand-accent focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5" />
              <label htmlFor="highlight" className="text-xs font-medium text-white cursor-pointer select-none">Colocar em destaque</label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-text-muted mb-1">Status</label>
            <Select {...register('status')}>
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
            </Select>
            {errors.status && <p className="text-red-400 text-[10px] mt-1">{errors.status.message}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-brand-border/40">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>Cancelar</Button>
            <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>Salvar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
