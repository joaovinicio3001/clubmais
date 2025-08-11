
import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import Spinner from '../components/Spinner';
import Modal from '../components/Modal';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isForgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      // Navegação será feita pelo listener em App.tsx
    } catch (error: any) {
      setError(error.error_description || error.message);
    } finally {
      setLoading(false);
    }
  };
  
  const handleForgotPassword = async (e: React.FormEvent) => {
      e.preventDefault();
      setForgotLoading(true);
      setForgotMessage('');
      setError(null);

      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
          redirectTo: `${window.location.origin}/#/update-password`,
      });

      if(error){
          setError(error.message);
      } else {
          setForgotMessage('Link de recuperação enviado! Verifique seu e-mail.');
      }
      setForgotLoading(false);
  }

  return (
    <div className="bg-dark min-h-screen flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center mb-8">
            <img src="https://cfbqnanfqzixbjqhoytz.supabase.co/storage/v1/object/sign/logo/logo_clubmais-removebg-preview.png?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV81ZDYzYTQ5Mi1kYWMzLTQ3OWQtODk2Yy1lYzI3ZTUwZTczZDQiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJsb2dvL2xvZ29fY2x1Ym1haXMtcmVtb3ZlYmctcHJldmlldy5wbmciLCJpYXQiOjE3NTQ2NjU0MjQsImV4cCI6NDkwODI2NTQyNH0.Ji73XYHcpS4ghppg1_QeyNeQPgozwZm-OBzWI_7MRgM" alt="Clube + Logo" className="h-20 w-auto" />
        </div>
        <div className="bg-dark-accent shadow-2xl rounded-xl p-8">
          <h2 className="text-3xl font-bold text-center text-white mb-8">Login</h2>
          {error && <p className="bg-red-900/50 text-red-300 p-3 rounded-lg text-center mb-4">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="email">
                E-mail
              </label>
              <input
                className="w-full bg-gray-900 text-gray-300 border border-gray-700 rounded-lg py-3 px-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                id="email"
                type="email"
                placeholder=""
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="password">
                  Senha
                </label>
                 <button type="button" onClick={() => setForgotModalOpen(true)} className="text-sm text-blue-400 hover:underline font-medium">
                  Esqueceu a senha?
                </button>
              </div>
              <input
                className="w-full bg-gray-900 text-gray-300 border border-gray-700 rounded-lg py-3 px-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                id="password"
                type="password"
                placeholder=""
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="pt-2 space-y-4">
              <button
                className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline transition-colors duration-200 flex justify-center items-center disabled:bg-primary-hover"
                type="submit"
                disabled={loading}
              >
                {loading ? <Spinner size="sm" /> : 'Entrar'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <Modal isOpen={isForgotModalOpen} onClose={() => setForgotModalOpen(false)} title="Recuperar Senha">
         <div>
            {forgotMessage ? (
                 <p className="bg-green-900/50 text-green-300 p-3 rounded-lg text-center">{forgotMessage}</p>
            ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                    <p className="text-gray-400 text-sm">Digite seu e-mail para receber um link de recuperação de senha.</p>
                    <div>
                        <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="forgot-email">
                            E-mail
                        </label>
                         <input
                            className="w-full bg-gray-900 text-gray-300 border border-gray-700 rounded-lg py-3 px-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                            id="forgot-email"
                            type="email"
                            placeholder="seuemail@exemplo.com"
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value)}
                            required
                            disabled={forgotLoading}
                        />
                    </div>
                     <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={() => setForgotModalOpen(false)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">Cancelar</button>
                        <button type="submit" disabled={forgotLoading} className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-primary-hover transition-colors flex justify-center items-center disabled:bg-primary-hover">
                             {forgotLoading ? <Spinner size="sm" /> : 'Enviar'}
                        </button>
                    </div>
                </form>
            )}
         </div>
      </Modal>
    </div>
  );
};

export default LoginPage;