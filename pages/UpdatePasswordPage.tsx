
import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import Spinner from '../components/Spinner';

const UpdatePasswordPage: React.FC = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if(password !== confirmPassword) {
            setError("As senhas não coincidem.");
            return;
        }
        if(password.length < 6) {
            setError("A senha deve ter no mínimo 6 caracteres.");
            return;
        }

        setLoading(true);
        setError(null);
        setMessage(null);

        const { error } = await supabase.auth.updateUser({ password });

        if (error) {
            setError(error.message);
        } else {
            setMessage("Senha atualizada com sucesso! Você será redirecionado para o login.");
            setTimeout(() => {
                navigate('/login');
            }, 3000);
        }
        setLoading(false);
    }
    
    return (
        <div className="bg-dark min-h-screen flex flex-col justify-center items-center p-4">
            <div className="w-full max-w-md">
                 <div className="flex items-center justify-center mb-8">
                    <svg className="h-10 w-10 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                    </svg>
                    <span className="text-white text-4xl mx-3 font-bold">Clube +</span>
                </div>
                <div className="bg-dark-accent shadow-2xl rounded-xl p-8">
                    <h2 className="text-3xl font-bold text-center text-white mb-8">Redefinir Senha</h2>
                    
                    {error && <p className="bg-red-900/50 text-red-300 p-3 rounded-lg text-center mb-4">{error}</p>}
                    {message && <p className="bg-green-900/50 text-green-300 p-3 rounded-lg text-center mb-4">{message}</p>}

                    {!message && (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="password">
                                    Nova Senha
                                </label>
                                <input
                                    className="w-full bg-gray-900 text-gray-300 border border-gray-700 rounded-lg py-3 px-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                    id="password"
                                    type="password"
                                    placeholder="********"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    disabled={loading}
                                />
                            </div>
                            <div>
                                <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="confirm-password">
                                    Confirmar Nova Senha
                                </label>
                                <input
                                    className="w-full bg-gray-900 text-gray-300 border border-gray-700 rounded-lg py-3 px-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                    id="confirm-password"
                                    type="password"
                                    placeholder="********"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                    disabled={loading}
                                />
                            </div>
                             <div className="pt-2">
                                <button
                                    className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition-colors duration-200 flex justify-center items-center disabled:bg-primary-hover"
                                    type="submit"
                                    disabled={loading}
                                >
                                    {loading ? <Spinner size="sm" /> : 'Salvar Nova Senha'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UpdatePasswordPage;
