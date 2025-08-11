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

const WhatsAppPage: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState<'name' | 'cpf' | 'phone' | 'loyaltyCard'>('name');
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm) {
            setSelectedCustomer(null);
            return;
        }
        setLoading(true);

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

        if (error || !data) {
            alert('Cliente não encontrado.');
            setSelectedCustomer(null);
        } else {
            setSelectedCustomer(keysToCamel(data) as Customer);
        }
        setLoading(false);
    };
    
    const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        if (searchType === 'cpf') value = formatCPF(value);
        if (searchType === 'phone') value = formatPhone(value);
        setSearchTerm(value);
    };

    const handleSendWhatsApp = () => {
        if (!selectedCustomer || !selectedCustomer.phone || !message.trim()) {
            alert('Selecione um cliente com um número de telefone válido e escreva uma mensagem.');
            return;
        }
        const phone = selectedCustomer.phone.replace(/\D/g, '');
        // Assuming Brazilian numbers, add country code 55
        const fullPhone = `55${phone}`;
        const encodedMessage = encodeURIComponent(message);
        const url = `https://wa.me/${fullPhone}?text=${encodedMessage}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const MessagePanel = () => {
        if (loading) {
            return <div className="text-center py-20 bg-dark-accent rounded-xl mt-8"><Spinner size="lg" /></div>;
        }

        if (!selectedCustomer) {
            return (
                <div className="text-center py-20 bg-dark-accent rounded-xl mt-8">
                    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="mt-2 text-lg font-medium text-white">Busque por um cliente</h3>
                    <p className="mt-1 text-sm text-gray-400">Use o formulário acima para enviar uma mensagem via WhatsApp.</p>
                </div>
            )
        }

        return (
            <div className="mt-8 bg-dark-accent rounded-xl shadow-lg p-8 max-w-2xl mx-auto">
                <div className="border-b border-gray-700 pb-4 mb-6">
                    <h2 className="text-2xl font-bold text-white">Enviar para: {selectedCustomer.name}</h2>
                    <p className="text-sm text-gray-400">
                        {selectedCustomer.phone ? `Telefone: ${formatPhone(selectedCustomer.phone)}` : 'Cliente sem telefone cadastrado.'}
                    </p>
                </div>
                
                <div className="space-y-4">
                     <div>
                        <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-1">
                          Mensagem
                        </label>
                        <textarea
                          id="message"
                          rows={6}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"
                          placeholder="Escreva sua mensagem aqui..."
                        />
                    </div>
                    <div className="pt-2 flex justify-end">
                        <button 
                          onClick={handleSendWhatsApp}
                          disabled={!selectedCustomer.phone || !message.trim()}
                          className="flex items-center gap-2 bg-green-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                               <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 4.315 1.731 6.096l-.537 1.952 1.994-.524zM12.011 7.218c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-1.134-1.012-1.91-2.262-2.129-2.658-.218-.396-.055-.615.094-.757.13-.124.297-.306.446-.455.149-.149.198-.248.297-.416.099-.167.049-.315-.025-.464-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                            </svg>
                            Enviar via WhatsApp
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
         <div>
            <h1 className="text-4xl font-bold text-white mb-8">Enviar WhatsApp</h1>
            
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

            <MessagePanel />
        </div>
    )
}

export default WhatsAppPage;
