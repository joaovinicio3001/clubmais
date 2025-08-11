
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Customer, Prize, CustomerHistory } from '../types';
import Modal from '../components/Modal';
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

const PontuationPage: React.FC = () => {
    const [prizes, setPrizes] = useState<Prize[]>([]);
    const [loadingPrizes, setLoadingPrizes] = useState(true);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState<'name' | 'cpf' | 'phone' | 'loyaltyCard'>('name');
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [searchLoading, setSearchLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    
    const [activeTab, setActiveTab] = useState<'pontuar' | 'extrato' | 'resgatar'>('pontuar');
    const [pointsToAdd, setPointsToAdd] = useState<string>('');
    const [pointDescription, setPointDescription] = useState('');

    const [isRedeemModalOpen, setRedeemModalOpen] = useState(false);
    const [prizeToRedeem, setPrizeToRedeem] = useState<Prize | null>(null);

    const location = useLocation();

    useEffect(() => {
        const fetchPrizes = async () => {
            setLoadingPrizes(true);
            const { data, error } = await supabase.from('prizes').select('*').order('points_required');
            if (error) {
                alert('Erro ao carregar prêmios.');
            } else {
                setPrizes(keysToCamel(data) as Prize[]);
            }
            setLoadingPrizes(false);
        };
        fetchPrizes();
    }, []);

    useEffect(() => {
        if (location.hash === '#resgatar' && selectedCustomer) {
            setActiveTab('resgatar');
        }
    }, [location, selectedCustomer]);

    const refreshSelectedCustomer = async (customerId: string) => {
        const { data: customerData, error: customerError } = await supabase.from('customers').select('*').eq('id', customerId).single();
        if (customerError || !customerData) {
            setSelectedCustomer(null);
            return;
        }

        const { data: historyData, error: historyError } = await supabase.from('customer_history').select('*').eq('customer_id', customerId).order('created_at', { ascending: false });
        
        const history = historyError || !historyData ? [] : (historyData).map(h => ({ date: new Date(h.created_at).toLocaleDateString('pt-BR'), type: h.type as any, points: h.points, description: h.description }));
        
        const customerWithHistory = {
            ...keysToCamel(customerData),
            history
        } as Customer;
        
        setSelectedCustomer(customerWithHistory);
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm) {
            setSelectedCustomer(null);
            return;
        }
        setSearchLoading(true);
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
            alert('Cliente não encontrado.');
        } else if (!data) {
            alert('Cliente não encontrado.');
        } else {
            await refreshSelectedCustomer(data.id);
        }
        setSearchLoading(false);
    };

    const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        if (searchType === 'cpf') value = formatCPF(value);
        if (searchType === 'phone') value = formatPhone(value);
        setSearchTerm(value);
    };

    const handleAddPoints = async () => {
        const pointsValue = parseInt(pointsToAdd, 10);
        if (!selectedCustomer || !pointsToAdd || isNaN(pointsValue) || pointsValue <= 0) {
            alert('Por favor, insira um valor de pontos válido.');
            return;
        }
        setActionLoading(true);

        const newPoints = selectedCustomer.points + pointsValue;
        const { error: updateError } = await supabase.from('customers').update({ points: newPoints } as any).eq('id', selectedCustomer.id);
        if (updateError) {
            alert(`Erro ao atualizar pontos: ${updateError.message}`);
            setActionLoading(false);
            return;
        }

        const { error: historyError } = await supabase.from('customer_history').insert({
            customer_id: selectedCustomer.id, type: 'earned', points: pointsValue, description: pointDescription || 'Pontos adicionados manualmente'
        } as any);
        if (historyError) alert(`Atenção: Pontos adicionados mas houve um erro ao salvar o histórico: ${historyError.message}`);
        
        await refreshSelectedCustomer(selectedCustomer.id);
        alert(`${pointsValue} pontos adicionados com sucesso!`);
        setPointsToAdd('');
        setPointDescription('');
        setActionLoading(false);
    };

    const openRedeemModal = (prize: Prize) => {
        setPrizeToRedeem(prize);
        setRedeemModalOpen(true);
    };

    const handleRedeemPrize = async () => {
        if (!selectedCustomer || !prizeToRedeem) return;
        setActionLoading(true);

        const { error: rpcError } = await supabase.rpc('redeem_prize', {
            p_customer_id: selectedCustomer.id,
            p_prize_id: prizeToRedeem.id
        });

        if (rpcError) {
            alert(`Erro ao resgatar prêmio: ${rpcError.message}`);
            console.error('RPC Error:', rpcError);
        } else {
            alert(`Prêmio "${prizeToRedeem.name}" resgatado com sucesso!`);
            // Refresh prizes list as well
            const { data: newPrizes } = await supabase.from('prizes').select('*').order('points_required');
            if(newPrizes) setPrizes(keysToCamel(newPrizes) as Prize[]);
        }
        
        await refreshSelectedCustomer(selectedCustomer.id);
        setActionLoading(false);
        setRedeemModalOpen(false);
        setPrizeToRedeem(null);
    };

    const CustomerInfoPanel = () => {
        if(searchLoading) {
            return <div className="text-center py-20 bg-dark-accent rounded-xl mt-8"><Spinner size="lg" /></div>;
        }

        if (!selectedCustomer) {
            return (
                <div className="text-center py-20 bg-dark-accent rounded-xl mt-8">
                    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="mt-2 text-lg font-medium text-white">Busque por um cliente</h3>
                    <p className="mt-1 text-sm text-gray-400">Use o formulário acima para encontrar um cliente e gerenciar seus pontos.</p>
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
                <div>
                    <div className="border-b border-gray-700">
                        <nav className="flex -mb-px space-x-6 px-6">
                           <button onClick={() => setActiveTab('pontuar')} className={`py-4 px-1 font-semibold text-sm border-b-2 ${activeTab === 'pontuar' ? 'border-primary text-primary' : 'border-transparent text-gray-400 hover:text-gray-200'}`}>Pontuar</button>
                           <button onClick={() => setActiveTab('extrato')} className={`py-4 px-1 font-semibold text-sm border-b-2 ${activeTab === 'extrato' ? 'border-primary text-primary' : 'border-transparent text-gray-400 hover:text-gray-200'}`}>Extrato</button>
                           <button onClick={() => setActiveTab('resgatar')} className={`py-4 px-1 font-semibold text-sm border-b-2 ${activeTab === 'resgatar' ? 'border-primary text-primary' : 'border-transparent text-gray-400 hover:text-gray-200'}`}>Resgatar Prêmios</button>
                        </nav>
                    </div>
                    <div className="p-6">
                        {activeTab === 'pontuar' && (
                             <div className="space-y-4 max-w-md mx-auto">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Pontos a Adicionar</label>
                                    <input type="text" inputMode="numeric" pattern="[0-9]*" value={pointsToAdd} onChange={e => setPointsToAdd(e.target.value.replace(/\D/g, ''))} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Descrição (Opcional)</label>
                                    <input type="text" value={pointDescription} onChange={e => setPointDescription(e.target.value)} placeholder="Ex: Compra de R$50" className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3"/>
                                </div>
                                <div className="pt-2">
                                     <button onClick={handleAddPoints} disabled={actionLoading} className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-hover transition-colors flex justify-center items-center disabled:bg-primary-hover">
                                        {actionLoading ? <Spinner size="sm" /> : 'Confirmar Pontuação'}
                                     </button>
                                </div>
                            </div>
                        )}
                         {activeTab === 'extrato' && (
                            <div>
                                <ul className="list-disc list-inside max-h-96 overflow-y-auto space-y-2 pr-2">
                                    {selectedCustomer.history?.length > 0 ? selectedCustomer.history.map((h, i) => (
                                        <li key={i} className={`p-3 rounded-lg ${h.type === 'earned' ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
                                            {h.date}: <span className="font-bold">{h.type === 'earned' ? '+' : '-'}{h.points}</span> pontos ({h.description})
                                        </li>
                                    )) : <p className="text-gray-400">Nenhum histórico para exibir.</p>}
                                </ul>
                            </div>
                        )}
                        {activeTab === 'resgatar' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[60vh] overflow-y-auto pr-2">
                               {loadingPrizes ? <Spinner /> : prizes.map(prize => {
                                   const hasEnoughPoints = selectedCustomer.points >= prize.pointsRequired;
                                   const inStock = prize.stock > 0;
                                   const canRedeem = hasEnoughPoints && inStock;

                                   let buttonText = 'Resgatar';
                                   if (!inStock) buttonText = 'Fora de Estoque';
                                   else if (!hasEnoughPoints) buttonText = 'Pontos Insuficientes';

                                   return (
                                     <div key={prize.id} className={`bg-gray-900 rounded-lg shadow-md p-4 flex flex-col justify-between relative transition-opacity duration-300 ${!canRedeem ? 'opacity-60' : ''}`}>
                                        {!inStock && <div className="absolute top-2 right-2 bg-red-700 text-white text-xs font-bold px-2 py-1 rounded-full z-10 shadow-lg">ESGOTADO</div>}
                                        <div>
                                            <img src={prize.imageUrl} alt={prize.name} className={`w-full h-32 object-cover rounded-md mb-3 ${!inStock ? 'filter grayscale' : ''}`} />
                                            <h4 className="font-bold text-white">{prize.name}</h4>
                                            <p className={`font-bold transition-colors ${hasEnoughPoints ? 'text-yellow-400' : 'text-red-500'}`}>{prize.pointsRequired.toLocaleString()} pontos</p>
                                            <p className="text-xs text-gray-400">Estoque: {prize.stock}</p>
                                        </div>
                                        <button onClick={() => openRedeemModal(prize)} disabled={!canRedeem || actionLoading} className={`mt-4 w-full text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:bg-gray-700 disabled:cursor-not-allowed ${canRedeem ? 'bg-primary hover:bg-primary-hover' : 'bg-gray-600'}`}>
                                            {actionLoading && prizeToRedeem?.id === prize.id ? <Spinner size="sm"/> : buttonText}
                                        </button>
                                     </div>
                                   );
                               })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div>
            <h1 className="text-4xl font-bold text-white mb-8">Pontuação & Resgate</h1>
            
            <div className="bg-dark-accent p-6 rounded-xl shadow-lg">
                <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-center gap-4">
                    <div className="flex-grow w-full md:w-auto">
                        <select id="searchType" value={searchType} onChange={(e) => setSearchType(e.target.value as any)} className="w-full h-full bg-gray-900 border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3">
                            <option value="name">Nome</option>
                            <option value="cpf">CPF</option>
                            <option value="phone">Celular</option>
                            <option value="loyaltyCard">N° do Cartão</option>
                        </select>
                    </div>
                    <div className="flex-grow-[3] w-full md:w-auto">
                         <input id="searchTerm" type="text" placeholder={`Buscar por ${searchType}...`} value={searchTerm} onChange={handleSearchTermChange} className="w-full bg-gray-900 border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" />
                    </div>
                    <button type="submit" className="w-full md:w-auto bg-primary hover:bg-primary-hover text-white font-bold py-2 px-6 rounded-lg transition-colors flex-shrink-0">
                        Buscar
                    </button>
                </form>
            </div>

            <CustomerInfoPanel />

            <Modal isOpen={isRedeemModalOpen} onClose={() => setRedeemModalOpen(false)} title="Confirmar Resgate">
                 {selectedCustomer && prizeToRedeem && (
                    <div>
                        <p className="text-gray-300 mb-2">
                           Você tem certeza que deseja resgatar o prêmio <span className="font-bold text-white">"{prizeToRedeem.name}"</span> para o cliente <span className="font-bold text-white">{selectedCustomer.name}</span>?
                        </p>
                        <p className="text-yellow-400 font-bold text-lg mb-6">
                            Isto custará {prizeToRedeem.pointsRequired.toLocaleString()} pontos.
                        </p>
                        <p className="text-gray-400">
                           Saldo atual: {selectedCustomer.points.toLocaleString()} pontos<br/>
                           Saldo após resgate: {(selectedCustomer.points - prizeToRedeem.pointsRequired).toLocaleString()} pontos
                        </p>
                         <div className="flex justify-end gap-4 mt-8">
                            <button onClick={() => setRedeemModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                            <button onClick={handleRedeemPrize} disabled={actionLoading} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors flex justify-center items-center disabled:bg-primary-hover">
                                {actionLoading ? <Spinner size="sm" /> : 'Confirmar Resgate'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default PontuationPage;