

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Product } from '../types';
import Modal from '../components/Modal';
import { supabase } from '../lib/supabaseClient';
import { keysToCamel, keysToSnake } from '../lib/utils';
import Spinner from '../components/Spinner';

const emptyProduct: Omit<Product, 'id' | 'createdAt'> = { name: '', price: 0, category: '', imageUrl: '', stock: 0 };

const ProductsPage: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [isModalOpen, setModalOpen] = useState(false);
    const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Partial<Product> | null>(null);
    const [productToDelete, setProductToDelete] = useState<Product | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase.from('products').select('*').order('name');
        if (error) {
            console.error('Error fetching products:', error);
            alert('Erro ao carregar produtos.');
        } else {
            setProducts(keysToCamel(data) as Product[]);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const openModal = (product: Product | null = null) => {
        setSelectedProduct(product ? { ...product } : { ...emptyProduct });
        setSelectedFile(null);
        setModalOpen(true);
    };

    const openDeleteModal = (product: Product) => {
        setProductToDelete(product);
        setDeleteModalOpen(true);
    };

    const handleSave = async () => {
        if (!selectedProduct || !selectedProduct.name || !selectedProduct.category) {
            alert('Nome e Categoria são obrigatórios.');
            return;
        }
        setActionLoading(true);

        let imageUrl = selectedProduct.imageUrl || '';

        if (selectedFile) {
            const fileExt = selectedFile.name.split('.').pop();
            const fileName = `${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('imagenspremios')
                .upload(filePath, selectedFile);

            if (uploadError) {
                alert(`Erro ao fazer upload da imagem: ${uploadError.message}`);
                setActionLoading(false);
                return;
            }

            const { data: { publicUrl } } = supabase.storage
                .from('imagenspremios')
                .getPublicUrl(filePath);
            
            imageUrl = publicUrl;
        }

        const productData = keysToSnake({
            name: selectedProduct.name,
            price: selectedProduct.price || 0,
            category: selectedProduct.category,
            stock: selectedProduct.stock || 0,
            imageUrl: imageUrl,
        });

        let error;
        if (selectedProduct.id) { // Edit
            ({ error } = await supabase.from('products').update(productData as any).eq('id', selectedProduct.id));
        } else { // Add
            ({ error } = await supabase.from('products').insert(productData as any));
        }

        if (error) {
            alert(`Erro ao salvar produto: ${error.message}`);
        } else {
            await fetchProducts();
        }

        setActionLoading(false);
        setModalOpen(false);
        setSelectedFile(null);
    };

    const handleDelete = async () => {
        if (productToDelete) {
            setActionLoading(true);
            const { error } = await supabase.from('products').delete().eq('id', productToDelete.id);
            if (error) {
                alert(`Erro ao excluir produto: ${error.message}`);
            } else {
                await fetchProducts();
            }
            setDeleteModalOpen(false);
            setProductToDelete(null);
            setActionLoading(false);
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const parsedValue = name === 'price' || name === 'stock' ? parseFloat(value) : value;
        setSelectedProduct(prev => prev ? { ...prev, [name]: parsedValue } : null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const visibleProducts = useMemo(() => {
        return products.filter(p => !p.name.startsWith('[Venda Manual]'));
    }, [products]);

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-4xl font-bold text-white">Produtos & Estoque</h1>
                <button onClick={() => openModal()} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-lg transition-colors">
                    Adicionar Produto
                </button>
            </div>

            <div className="bg-dark-accent shadow-lg rounded-xl overflow-x-auto">
                <table className="min-w-full">
                    <thead>
                        <tr>
                            <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Produto</th>
                            <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Categoria</th>
                            <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Preço</th>
                            <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Estoque</th>
                            <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleProducts.map(product => (
                            <tr key={product.id} className="hover:bg-gray-800/60 transition-colors duration-200">
                                <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                    <div className="flex items-center">
                                        <div className="flex-shrink-0 w-12 h-12">
                                            <img className="w-full h-full rounded-lg object-cover" src={product.imageUrl || 'https://placehold.co/100x100?text=Sem+Img'} alt={product.name} />
                                        </div>
                                        <div className="ml-4">
                                            <p className="text-white font-medium whitespace-nowrap">{product.name}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                    <p className="text-gray-300 whitespace-nowrap">{product.category}</p>
                                </td>
                                <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                    <p className="text-white font-medium whitespace-nowrap">R$ {product.price.toFixed(2)}</p>
                                </td>
                                <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                    <span className={`relative inline-block px-3 py-1 font-semibold leading-tight rounded-full ${product.stock < 10 ? 'text-red-300' : 'text-green-300'}`}>
                                        <span aria-hidden className={`absolute inset-0 ${product.stock < 10 ? 'bg-red-900' : 'bg-green-900'} opacity-50 rounded-full`}></span>
                                        <span className="relative">{product.stock}</span>
                                    </span>
                                </td>
                                <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                    <button onClick={() => openModal(product)} className="font-semibold text-blue-400 hover:text-blue-300 transition-colors mr-4">Editar</button>
                                    <button onClick={() => openDeleteModal(product)} className="font-semibold text-red-500 hover:text-red-400 transition-colors">Excluir</button>
                                </td>
                            </tr>
                        ))}
                         {visibleProducts.length === 0 && (
                            <tr>
                                <td colSpan={5} className="text-center py-10 text-gray-400">
                                    Nenhum produto cadastrado.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={selectedProduct?.id ? 'Editar Produto' : 'Adicionar Produto'}>
                {selectedProduct && (
                    <form onSubmit={(e) => {e.preventDefault(); handleSave()}} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Nome do Produto</label>
                            <input type="text" name="name" value={selectedProduct.name || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Categoria</label>
                            <input type="text" name="category" value={selectedProduct.category || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" required />
                        </div>
                        <div className="flex gap-4">
                            <div className="w-1/2">
                                <label className="block text-sm font-medium text-gray-300 mb-1">Preço (R$)</label>
                                <input type="number" name="price" value={selectedProduct.price || 0} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" step="0.01" min="0" required />
                            </div>
                            <div className="w-1/2">
                                <label className="block text-sm font-medium text-gray-300 mb-1">Estoque</label>
                                <input type="number" name="stock" value={selectedProduct.stock || 0} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" min="0" required/>
                            </div>
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Imagem do Produto</label>
                            <div className="mt-2 flex items-center gap-4">
                                <img
                                    src={selectedFile ? URL.createObjectURL(selectedFile) : selectedProduct.imageUrl || 'https://placehold.co/400x300?text=Sem+Imagem'}
                                    alt="Preview"
                                    className="w-24 h-24 rounded-lg object-cover bg-gray-800"
                                />
                                <input
                                    type="file"
                                    id="imageUpload"
                                    name="imageUpload"
                                    accept="image/png, image/jpeg"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                                <label
                                    htmlFor="imageUpload"
                                    className="cursor-pointer bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                                >
                                    {actionLoading ? "Enviando..." : "Trocar Imagem"}
                                </label>
                            </div>
                        </div>
                         <div className="flex justify-end gap-4 mt-8">
                            <button type="button" onClick={() => setModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                            <button type="submit" disabled={actionLoading} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors w-24 flex justify-center items-center">
                                {actionLoading ? <Spinner size="sm"/> : 'Salvar'}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>
            
            <Modal isOpen={isDeleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirmar Exclusão">
                {productToDelete && (
                     <div>
                        <p className="text-gray-300 mb-8">
                            Você tem certeza que deseja excluir o produto <span className="font-bold text-white">{productToDelete.name}</span>?
                        </p>
                         <div className="flex justify-end gap-4">
                            <button onClick={() => setDeleteModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                            <button onClick={handleDelete} disabled={actionLoading} className="bg-red-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-colors w-24 flex justify-center items-center">
                                {actionLoading ? <Spinner size="sm"/> : 'Excluir'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default ProductsPage;
