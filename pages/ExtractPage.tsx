import React, { useState } from 'react';
import { Customer } from '../types';
import { supabase } from '../lib/supabaseClient';
import { keysToCamel } from '../lib/utils';
import Spinner from '../components/Spinner';

// Utils
const formatCPF = (value: string): string => {
    return value.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').substring(0, 14);
};

const formatPhone = (value: string): string => {
    return value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').substring(0, 15);
};

const ExtractPage: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState<'name' | 'cpf' | 'phone' | 'loyaltyCard'>('name');
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm) {
            setSelectedCustomer(null);
            return;
        }
        setLoading(true);
        setSelectedCustomer(null);

        let query = supabase.from('customers').select('*');
        if (searchType === 'name') {
            query = query.ilike('name', `%${searchTerm}%`);
        } else if (searchType === 'cpf' || searchType === 'phone') {
            const strippedSearch = searchTerm.replace(/\D/g, '');
            const dbField = searchType === 'cpf' ? 'cpf' : 'phone';
            query = query.eq(dbField, strippedSearch);
        } else {
            query = query.eq('loyalty_card', searchTerm);
        }
        
        const { data, error } = await query.maybeSingle();

        if (error) {
            console.error(error);
            alert('Erro ao buscar cliente.');
        } else if (!data) {
            alert('Cliente não encontrado.');
        } else {
            const { data: historyData, error: historyError } = await supabase
                .from('customer_history')
                .select('*')
                .eq('customer_id', data.id)
                .order('created_at', { ascending: false });
            
            const history = historyError || !historyData ? [] : historyData.map(h => ({ date: new Date(h.created_at).toLocaleDateString('pt-BR'), type: h.type as any, points: h.points, description: h.description }));
            
            const customerWithHistory = {
                ...keysToCamel(data),
                history
            } as Customer;
            setSelectedCustomer(customerWithHistory);
        }
        setLoading(false);
    };
    
    const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        if (searchType === 'cpf') {
            value = formatCPF(value);
        } else if (searchType === 'phone') {
            value = formatPhone(value);
        }
        setSearchTerm(value);
    };

    const CustomerInfoPanel = () => {
        if(loading) {
             return <div className="text-center py-20 bg-dark-accent rounded-xl mt-8"><Spinner size="lg" /></div>;
        }

        if (!selectedCustomer) {
            return (
                <div className="text-center py-20 bg-dark-accent rounded-xl mt-8">
                    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="mt-2 text-lg font-medium text-white">Busque por um cliente</h3>
                    <p className="mt-1 text-sm text-gray-400">Use o formulário acima para consultar o extrato completo.</p>
                </div>
            )
        }

        return (
            <div className="mt-8 bg-dark-accent rounded-xl shadow-lg">
                <div className="p-6 border-b border-gray-700 flex justify-between items-start">
                    <div>
                        <h2 className="text-2xl font-bold text-white">{selectedCustomer.name}</h2>
                        <p className="text-sm text-gray-400">{formatCPF(selectedCustomer.cpf || '')} | {selectedCustomer.loyaltyCard}</p>
                    </div>
                    <div className="text-right">
                         <p className="text-sm text-gray-400">Saldo de Pontos</p>
                         <p className="text-3xl font-extrabold text-yellow-400">{selectedCustomer.points.toLocaleString()}</p>
                    </div>
                </div>
                <div className="p-6">
                     <h3 className="text-xl font-semibold text-white mb-4">Histórico de Transações</h3>
                     <ul className="max-h-[60vh] overflow-y-auto space-y-3 pr-2">
                        {selectedCustomer.history?.length > 0 ? (
                            selectedCustomer.history.map((h, i) => (
                               <li key={i} className={`p-4 rounded-lg flex justify-between items-center ${h.type === 'earned' ? 'bg-green-900/40' : 'bg-red-900/40'}`}>
                                   <div>
                                       <p className="font-semibold text-white">{h.description}</p>
                                       <p className="text-xs text-gray-400">{h.date}</p>
                                   </div>
                                   <div className={`font-bold text-lg ${h.type === 'earned' ? 'text-green-400' : 'text-red-400'}`}>
                                       {h.type === 'earned' ? '+' : '-'}{h.points}
                                   </div>
                               </li>
                            ))
                        ) : (
                            <p className="text-gray-400 text-center py-8">Nenhum histórico para exibir.</p>
                        )}
                    </ul>
                </div>
            </div>
        )
    }


    return (
         <div>
            <h1 className="text-4xl font-bold text-white mb-8">Extrato do Cliente</h1>
            
            <div className="bg-dark-accent p-6 rounded-xl shadow-lg">
                <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-center gap-4">
                    <div className="flex-grow w-full md:w-auto">
                        <label htmlFor="searchType" className="sr-only">Tipo de Pesquisa</label>
                        <select id="searchType" value={searchType} onChange={(e) => setSearchType(e.target.value as any)} className="w-full h-full bg-gray-900 border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3">
                            <option value="name">Nome</option>
                            <option value="cpf">CPF</option>
                            <option value="phone">Celular</option>
                            <option value="loyaltyCard">N° do Cartão</option>
                        </select>
                    </div>
                    <div className="flex-grow-[3] w-full md:w-auto">
                        <label htmlFor="searchTerm" className="sr-only">Termo de Pesquisa</label>
                         <input id="searchTerm" type="text" placeholder={`Buscar por ${searchType}...`} value={searchTerm} onChange={handleSearchTermChange} className="w-full bg-gray-900 border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" />
                    </div>
                    <button type="submit" className="w-full md:w-auto bg-primary hover:bg-primary-hover text-white font-bold py-2 px-6 rounded-lg transition-colors flex-shrink-0">
                        Buscar
                    </button>
                </form>
            </div>

            <CustomerInfoPanel />
        </div>
    )

}

export default ExtractPage;