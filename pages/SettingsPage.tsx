
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { keysToCamel, keysToSnake } from '../lib/utils';
import Spinner from '../components/Spinner';

interface SettingsData {
  businessName: string;
  businessCnpj: string;
  businessAddress: string;
  cardPrefix: string;
  cardStartRange: number;
  cardEndRange: number;
}

const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<Partial<SettingsData>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
      setLoading(true);
      const { data, error } = await supabase.from('settings').select('*').eq('id', 1).single();

      if (error && error.code !== 'PGRST116') { // Ignore 'exact-one row' error if no settings exist
          console.error("Error fetching settings:", error);
          alert("Erro ao carregar configurações.");
      } else if (data) {
          setSettings(keysToCamel(data));
      }
      setLoading(false);
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const parsedValue = ['cardStartRange', 'cardEndRange'].includes(name) ? parseInt(value, 10) : value;
    setSettings(prev => ({ ...prev, [name]: parsedValue }));
  };
  
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    const settingsData = { id: 1, ...keysToSnake(settings) };

    const { error } = await supabase.from('settings').upsert(settingsData, { onConflict: 'id' });
    
    if (error) {
        console.error("Error saving settings:", error);
        alert(`Erro ao salvar configurações: ${error.message}`);
    } else {
        alert("Configurações salvas com sucesso!");
    }
    setSaving(false);
  }

  const inputStyles = "mt-1 block w-full bg-gray-900 text-gray-300 border border-gray-700 rounded-lg focus:border-primary focus:ring-primary py-2 px-3";
  const labelStyles = "block text-sm font-medium text-gray-300";

  if (loading) {
      return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>
  }

  return (
    <div>
      <h1 className="text-4xl font-bold text-white mb-8">Configurações</h1>
      <form onSubmit={handleSave}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Business Settings Card */}
            <div className="bg-dark-accent p-8 rounded-xl shadow-lg">
              <h2 className="text-2xl font-bold text-white mb-4 border-b border-gray-700 pb-3">Dados do Estabelecimento</h2>
              <div className="space-y-4 mt-6">
                <div>
                  <label htmlFor="businessName" className={labelStyles}>Nome do Estabelecimento</label>
                  <input type="text" id="businessName" name="businessName" value={settings.businessName || ''} onChange={handleInputChange} className={inputStyles} />
                </div>
                <div>
                  <label htmlFor="businessCnpj" className={labelStyles}>CNPJ</label>
                  <input type="text" id="businessCnpj" name="businessCnpj" value={settings.businessCnpj || ''} onChange={handleInputChange} className={inputStyles} />
                </div>
                <div>
                  <label htmlFor="businessAddress" className={labelStyles}>Endereço</label>
                  <input type="text" id="businessAddress" name="businessAddress" value={settings.businessAddress || ''} onChange={handleInputChange} className={inputStyles} />
                </div>
              </div>
            </div>

            {/* Loyalty Card Settings Card */}
            <div className="bg-dark-accent p-8 rounded-xl shadow-lg">
              <h2 className="text-2xl font-bold text-white mb-4 border-b border-gray-700 pb-3">Faixas de Cartão Fidelidade</h2>
               <div className="space-y-4 mt-6">
                <div>
                  <label htmlFor="cardPrefix" className={labelStyles}>Prefixo</label>
                  <input type="text" id="cardPrefix" name="cardPrefix" value={settings.cardPrefix || ''} onChange={handleInputChange} className={inputStyles} />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label htmlFor="cardStartRange" className={labelStyles}>Nº Inicial</label>
                    <input type="number" id="cardStartRange" name="cardStartRange" value={settings.cardStartRange || 0} onChange={handleInputChange} className={inputStyles} />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="cardEndRange" className={labelStyles}>Nº Final</label>
                    <input type="number" id="cardEndRange" name="cardEndRange" value={settings.cardEndRange || 0} onChange={handleInputChange} className={inputStyles} />
                  </div>
                </div>
                 <p className="text-xs text-gray-400 !mt-2">
                    Exemplo de cartão: <span className="font-mono bg-gray-900 p-1 rounded-md">{settings.cardPrefix}{String(settings.cardStartRange || 1).padStart(4, '0')}</span>
                </p>
              </div>
            </div>
        </div>
        <div className="flex justify-end pt-8">
          <button type="submit" disabled={saving} className="bg-primary hover:bg-primary-hover text-white font-bold py-3 px-6 rounded-lg transition-colors w-48 flex justify-center items-center disabled:bg-primary-hover">
            {saving ? <Spinner size="sm" /> : "Salvar Tudo"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
