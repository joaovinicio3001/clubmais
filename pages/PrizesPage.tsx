
import React, { useState, useEffect, useCallback } from 'react';
import { Prize } from '../types';
import Modal from '../components/Modal';
import { supabase } from '../lib/supabaseClient';
import { keysToCamel, keysToSnake } from '../lib/utils';
import Spinner from '../components/Spinner';

const emptyPrize: Omit<Prize, 'id' | 'createdAt'> = { name: '', pointsRequired: 0, stock: 0, imageUrl: '' };

const PrizesPage: React.FC = () => {
    const [prizes, setPrizes] = useState<Prize[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setModalOpen] = useState(false);
    const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedPrize, setSelectedPrize] = useState<Partial<Prize> | null>(null);
    const [prizeToDelete, setPrizeToDelete] = useState<Prize | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const fetchPrizes = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase.from('prizes').select('*').order('points_required');
        if (error) {
            console.error('Error fetching prizes:', error);
            alert('Erro ao carregar prêmios.');
        } else {
            setPrizes(keysToCamel(data) as Prize[]);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchPrizes();
    }, [fetchPrizes]);

    const openModal = (prize: Prize | null = null) => {
        setSelectedPrize(prize ? { ...prize } : { ...emptyPrize });
        setSelectedFile(null);
        setModalOpen(true);
    };

    const openDeleteModal = (prize: Prize) => {
        setPrizeToDelete(prize);
        setDeleteModalOpen(true);
    };

    const handleSave = async () => {
        if (!selectedPrize || !selectedPrize.name || selectedPrize.pointsRequired === undefined) {
            alert('Por favor, preencha todos os campos obrigatórios.');
            return;
        }
        setActionLoading(true);

        let imageUrl = selectedPrize.imageUrl || '';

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

        const prizeData = keysToSnake({
            name: selectedPrize.name,
            pointsRequired: selectedPrize.pointsRequired,
            stock: selectedPrize.stock,
            imageUrl: imageUrl,
        });
        
        let error;
        if (selectedPrize.id) { // Edit
            ({ error } = await supabase.from('prizes').update(prizeData as any).eq('id', selectedPrize.id));
        } else { // Add
             ({ error } = await supabase.from('prizes').insert(prizeData as any));
        }

        if (error) {
            alert(`Erro ao salvar prêmio: ${error.message}`);
        } else {
            await fetchPrizes();
        }

        setActionLoading(false);
        setModalOpen(false);
        setSelectedFile(null);
    };

    const handleDelete = async () => {
        if (prizeToDelete) {
            setActionLoading(true);
            const { error } = await supabase.from('prizes').delete().eq('id', prizeToDelete.id);
            if (error) {
                alert(`Erro ao excluir prêmio: ${error.message}`);
            } else {
                await fetchPrizes();
            }
            setDeleteModalOpen(false);
            setPrizeToDelete(null);
            setActionLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const parsedValue = name === 'pointsRequired' || name === 'stock' ? parseInt(value, 10) : value;
        setSelectedPrize(prev => prev ? ({ ...prev, [name]: parsedValue }) : null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-4xl font-bold text-white">Prêmios & Estoque</h1>
                <button onClick={() => openModal()} className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-lg transition-colors">
                    Adicionar Prêmio
                </button>
            </div>
            
            {loading ? <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {prizes.map(prize => (
                        <div key={prize.id} className="bg-dark-accent rounded-xl shadow-lg overflow-hidden flex flex-col transition-all duration-300 hover:shadow-primary/20 hover:shadow-2xl hover:-translate-y-1">
                            <img className="w-full h-40 object-cover" src={prize.imageUrl || 'https://placehold.co/400x300?text=Sem+Imagem'} alt={prize.name} />
                            <div className="p-4 flex-grow flex flex-col">
                                <h4 className="text-lg font-semibold text-white flex-grow">{prize.name}</h4>
                                <p className="text-2xl font-bold text-yellow-400 mt-2">{prize.pointsRequired.toLocaleString()} pontos</p>
                                <div className="mt-4 flex justify-between items-center">
                                    <span className="text-sm font-medium text-gray-400">Estoque:</span>
                                    <span className={`font-bold px-2 py-0.5 rounded-full text-sm ${prize.stock < 10 ? 'bg-red-900/80 text-red-300' : 'bg-green-900/80 text-green-300'}`}>
                                        {prize.stock}
                                    </span>
                                </div>
                            </div>
                            <div className="p-3 bg-gray-900/50 flex justify-end gap-3">
                                <button onClick={() => openModal(prize)} className="text-sm font-semibold text-blue-400 hover:text-blue-300 transition-colors">Editar</button>
                                <button onClick={() => openDeleteModal(prize)} className="text-sm font-semibold text-red-500 hover:text-red-400 transition-colors">Excluir</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={selectedPrize?.id ? 'Editar Prêmio' : 'Adicionar Novo Prêmio'}>
                 {selectedPrize && (
                     <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-4">
                         <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Nome do Prêmio</label>
                            <input type="text" name="name" value={selectedPrize.name || ''} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" required />
                         </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Pontos Necessários</label>
                            <input type="number" name="pointsRequired" value={selectedPrize.pointsRequired || 0} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" required min="0" />
                         </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Estoque</label>
                            <input type="number" name="stock" value={selectedPrize.stock || 0} onChange={handleInputChange} className="block w-full bg-gray-900 text-gray-300 border border-gray-600 rounded-lg focus:border-primary focus:ring-primary py-2 px-3" required min="0" />
                         </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Imagem do Prêmio</label>
                            <div className="mt-2 flex items-center gap-4">
                                <img
                                    src={selectedFile ? URL.createObjectURL(selectedFile) : selectedPrize.imageUrl || 'https://placehold.co/400x300?text=Sem+Imagem'}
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

                         <div className="flex justify-end gap-4 pt-6">
                            <button type="button" onClick={() => setModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                            <button type="submit" disabled={actionLoading} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors w-24 flex justify-center items-center">
                                {actionLoading ? <Spinner size="sm"/> : 'Salvar'}
                            </button>
                        </div>
                    </form>
                 )}
            </Modal>
            
            <Modal isOpen={isDeleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirmar Exclusão">
                {prizeToDelete && (
                    <div>
                        <p className="text-gray-300 mb-8">
                            Você tem certeza que deseja excluir o prêmio <span className="font-bold text-white">{prizeToDelete.name}</span>?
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

export default PrizesPage;
