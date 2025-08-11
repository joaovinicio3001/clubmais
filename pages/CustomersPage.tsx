import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Customer } from '../types';
import Modal from '../components/Modal';
import { supabase } from '../lib/supabaseClient';
import { keysToCamel, keysToSnake } from '../lib/utils';
import Spinner from '../components/Spinner';

const emptyCustomer: Omit<Customer, 'id' | 'createdAt' | 'history' | 'points'> = { name: '', cpf: '', phone: '', email: '', loyaltyCard: '' };

// Utils
const validateCPF = (cpf: string): boolean => {
    cpf = cpf.replace(/[^\d]+/g, '');
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    let sum = 0;
    let remainder;
    for (let i = 1; i <= 9; i++) sum = sum + parseInt(cpf.substring(i - 1, i)) * (11 - i);
    remainder = (sum * 10) % 11;
    if ((remainder === 10) || (remainder === 11)) remainder = 0;
    if (remainder !== parseInt(cpf.substring(9, 10))) return false;
    sum = 0;
    for (let i = 1; i <= 10; i++) sum = sum + parseInt(cpf.substring(i - 1, i)) * (12 - i);
    remainder = (sum * 10) % 11;
    if ((remainder === 10) || (remainder === 11)) remainder = 0;
    if (remainder !== parseInt(cpf.substring(10, 11))) return false;
    return true;
};

const formatCPF = (value: string): string => {
    return value.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').substring(0, 14);
};

const formatPhone = (value: string): string => {
    return value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').substring(0, 15);
};


const CustomersPage: React.FC = () => {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [isModalOpen, setModalOpen] = useState(false);
    const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState<Partial<Customer> | null>(null);
    const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
    const [modalTab, setModalTab] = useState<'data' | 'history'>('data');
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState<'name' | 'cpf' | 'phone' | 'loyalty_card'>('name');
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const fetchCustomers = useCallback(async (currentSearchTerm: string, currentSearchType: typeof searchType) => {
        setLoading(true);
        let query = supabase.from('customers').select('*');

        if (currentSearchTerm) {
            if (currentSearchType === 'cpf' || currentSearchType === 'phone') {
                const strippedSearch = currentSearchTerm.replace(/\D/g, '');
                if (strippedSearch) {
                    query = query.eq(currentSearchType, strippedSearch);
                } else {
                    // if search term is not a valid partial number, don't search
                    setCustomers([]);
                    setLoading(false);
                    return;
                }
            } else if (currentSearchType === 'loyalty_card') {
                 query = query.eq('loyalty_card', currentSearchTerm);
            }
            else { // name
                query = query.ilike('name', `%${currentSearchTerm}%`);
            }
        }
        
        const { data, error } = await query.order('name', { ascending: true });

        if (error) {
            console.error('Error fetching customers:', error);
            alert('Erro ao carregar clientes.');
            setCustomers([]);
        } else {
            setCustomers(keysToCamel(data) as Customer[]);
        }
        setLoading(false);
    }, []);

    // Debounce search
    useEffect(() => {
        const timerId = setTimeout(() => {
            fetchCustomers(searchTerm, searchType);
        }, 500); // Debounce delay

        return () => {
            clearTimeout(timerId);
        };
    }, [searchTerm, searchType, fetchCustomers]);

    const openModal = async (customer: Customer | null = null) => {
        if (customer) {
            const { data: historyData, error } = await supabase
                .from('customer_history')
                .select('*')
                .eq('customer_id', customer.id)
                .order('created_at', { ascending: false });
            
            const history = error || !historyData ? [] : historyData.map(h => ({ date: new Date(h.created_at).toLocaleDateString('pt-BR'), type: h.type as any, points: h.points, description: h.description }));
            setSelectedCustomer({ ...customer, history });
        } else {
            setSelectedCustomer({ ...emptyCustomer, points: 0 });
        }
        setErrors({});
        setModalTab('data');
        setModalOpen(true);
    };

    const openDeleteModal = (customer: Customer) => {
        setCustomerToDelete(customer);
        setDeleteModalOpen(true);
    }

    const handleSave = async () => {
        if (!selectedCustomer) return;

        // Validation logic...
        const newErrors: { [key: string]: string } = {};
        if (!selectedCustomer?.name) newErrors.name = "Nome é obrigatório.";
        if (!selectedCustomer?.cpf) {
            newErrors.cpf = "CPF é obrigatório.";
        } else if (!validateCPF(selectedCustomer.cpf)) {
            newErrors.cpf = "CPF inválido.";
        }
        
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        setActionLoading(true);

        const customerPayload = {
            name: selectedCustomer.name,
            cpf: selectedCustomer.cpf?.replace(/\D/g, ''),
            phone: selectedCustomer.phone?.replace(/\D/g, ''),
            email: selectedCustomer.email,
            loyaltyCard: selectedCustomer.loyaltyCard,
        };

        const customerData = keysToSnake(customerPayload);

        let error;
        if (selectedCustomer?.id) { // Edit
            ({ error } = await supabase.from('customers').update(customerData as any).eq('id', selectedCustomer.id));
        } else { // Add
            ({ error } = await supabase.from('customers').insert({ ...customerData, points: 0 } as any));
        }

        if (error) {
            console.error('Error saving customer:', error);
            alert(`Erro ao salvar cliente: ${error.message}`);
        } else {
            await fetchCustomers(searchTerm, searchType); // Refresh list with current filter
            setModalOpen(false);
        }
        setActionLoading(false);
    };
    
    const handleDelete = async () => {
        if(customerToDelete) {
            setActionLoading(true);
            const { error } = await supabase.from('customers').delete().eq('id', customerToDelete.id);
            if (error) {
                console.error('Error deleting customer:', error);
                alert(`Erro ao excluir cliente: ${error.message}`);
            } else {
                await fetchCustomers(searchTerm, searchType);
            }
            setDeleteModalOpen(false);
            setCustomerToDelete(null);
            setActionLoading(false);
        }
    }
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        let formattedValue = value;
        if (name === 'cpf') formattedValue = formatCPF(value);
        if (name === 'phone') formattedValue = formatPhone(value);

        setSelectedCustomer(prev => prev ? ({ ...prev, [name]: formattedValue }) : null);
    };
    
    const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        // Don't format while typing for better UX on server-side search
        setSearchTerm(value);
    };
    
    const displaySearchTerm = useMemo(() => {
         if (searchType === 'cpf') return formatCPF(searchTerm);
         if (searchType === 'phone') return formatPhone(searchTerm);
         return searchTerm;
    }, [searchTerm, searchType]);


    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <h1 className="text-4xl font-bold text-white">Clientes</h1>
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <select value={searchType} onChange={(e) => setSearchType(e.target.value as any)} className="bg-dark-accent border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3">
                        <option value="name">Nome</option>
                        <option value="cpf">CPF</option>
                        <option value="phone">Celular</option>
                        <option value="loyalty_card">Cartão</option>
                    </select>
                    <input type="text" placeholder={`Buscar por ${searchType}...`} value={displaySearchTerm} onChange={handleSearchTermChange} className="w-full bg-dark-accent border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" />
                </div>
                <button onClick={() => openModal()} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-lg transition-colors w-full md:w-auto flex-shrink-0">
                    Adicionar Cliente
                </button>
            </div>

            {loading ? <div className="flex justify-center items-center h-64"><Spinner size="lg"/></div> : (
                <div className="bg-dark-accent shadow-lg rounded-xl overflow-x-auto">
                    <table className="min-w-full">
                        <thead>
                            <tr>
                                <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Nome</th>
                                <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Contato</th>
                                <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Pontos</th>
                                <th className="px-6 py-3 border-b border-gray-800 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.map(customer => (
                                <tr key={customer.id} className="hover:bg-gray-800/60 transition-colors duration-200">
                                    <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                        <p className="text-white font-medium whitespace-nowrap">{customer.name}</p>
                                        <p className="text-gray-400 whitespace-nowrap">{customer.loyaltyCard}</p>
                                    </td>
                                    <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                        <p className="text-white whitespace-nowrap">{formatCPF(customer.cpf || '')}</p>
                                        <p className="text-gray-400 whitespace-nowrap">{formatPhone(customer.phone || '')}</p>
                                    </td>
                                    <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                        <p className="text-white font-bold whitespace-nowrap">{customer.points}</p>
                                    </td>
                                    <td className="px-6 py-4 border-b border-gray-800 text-sm">
                                        <button onClick={() => openModal(customer)} className="font-semibold text-blue-400 hover:text-blue-300 transition-colors mr-4">Editar</button>
                                        <button onClick={() => openDeleteModal(customer)} className="font-semibold text-red-500 hover:text-red-400 transition-colors">Excluir</button>
                                    </td>
                                </tr>
                            ))}
                             {customers.length === 0 && !loading && (
                                <tr>
                                    <td colSpan={4} className="text-center py-10 text-gray-400">
                                        Nenhum cliente encontrado.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={selectedCustomer?.id ? 'Editar Cliente' : 'Adicionar Cliente'}>
                {selectedCustomer && (
                    <div>
                        <div className="border-b border-gray-700 mb-6">
                            <nav className="flex -mb-px space-x-6">
                                <button onClick={() => setModalTab('data')} className={`py-3 px-1 font-semibold text-sm border-b-2 ${modalTab === 'data' ? 'border-primary text-primary' : 'border-transparent text-gray-400 hover:text-gray-200'}`}>Dados Cadastrais</button>
                                {selectedCustomer.id && <button onClick={() => setModalTab('history')} className={`py-3 px-1 font-semibold text-sm border-b-2 ${modalTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-gray-400 hover:text-gray-200'}`}>Extrato de Pontos</button>}
                            </nav>
                        </div>

                        {modalTab === 'data' ? (
                             <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Nome Completo</label>
                                    <input type="text" name="name" value={selectedCustomer.name || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                    {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">CPF</label>
                                    <input type="text" name="cpf" value={selectedCustomer.cpf || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                    {errors.cpf && <p className="text-red-400 text-xs mt-1">{errors.cpf}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Celular</label>
                                    <input type="tel" name="phone" value={selectedCustomer.phone || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                </div>
                                 <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">E-mail</label>
                                    <input type="email" name="email" value={selectedCustomer.email || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                </div>
                                 <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Cartão Fidelidade</label>
                                    <input type="text" name="loyaltyCard" value={selectedCustomer.loyaltyCard || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                </div>
                                <div className="flex justify-end gap-4 pt-6">
                                    <button onClick={() => setModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                                    <button onClick={handleSave} disabled={actionLoading} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors flex justify-center items-center w-24">
                                        {actionLoading ? <Spinner size="sm" /> : 'Salvar'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <h4 className="font-bold text-lg mb-4">Pontos Atuais: {selectedCustomer.points}</h4>
                                <ul className="list-disc list-inside max-h-60 overflow-y-auto space-y-2 pr-2">
                                    {selectedCustomer.history?.map((h, i) => (
                                        <li key={i} className={`p-3 rounded-lg ${h.type === 'earned' ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
                                            {h.date}: <span className="font-bold">{h.type === 'earned' ? '+' : '-'}{h.points}</span> pontos ({h.description})
                                        </li>
                                    ))}
                                    {selectedCustomer.history?.length === 0 && <p className="text-gray-400">Nenhum histórico para exibir.</p>}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </Modal>
            
            <Modal isOpen={isDeleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirmar Exclusão">
                {customerToDelete && (
                    <div>
                        <p className="text-gray-300 mb-8">
                            Você tem certeza que deseja excluir o cliente <span className="font-bold text-white">{customerToDelete.name}</span>? Esta ação não pode ser desfeita.
                        </p>
                         <div className="flex justify-end gap-4">
                            <button onClick={() => setDeleteModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                            <button onClick={handleDelete} disabled={actionLoading} className="bg-red-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-colors flex justify-center items-center w-24">
                                {actionLoading ? <Spinner size="sm" /> : 'Excluir'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default CustomersPage;