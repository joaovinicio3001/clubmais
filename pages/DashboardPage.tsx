import React, { useEffect, useState } from 'react';
import DashboardCard from '../components/DashboardCard';
import { supabase } from '../lib/supabaseClient';
import Spinner from '../components/Spinner';

const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState({
    salesToday: 0,
    newCustomers: 0,
    pointsIssued: 0,
    prizesRedeemed: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();

      // Vendas Hoje
      const { data: salesData, error: salesError } = await supabase
        .from('sales')
        .select('total')
        .gte('created_at', todayISO);

      // Novos Clientes Hoje
      const { count: customersCount, error: customersError } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', todayISO);

      // Pontos emitidos e resgatados hoje
      const { data: historyData, error: historyError } = await supabase
        .from('customer_history')
        .select('type, points')
        .gte('created_at', todayISO);
      
      if (salesError || customersError || historyError) {
        console.error('Error fetching dashboard stats:', { salesError, customersError, historyError });
        setLoading(false);
        return;
      }

      const salesToday = (salesData || []).reduce((sum, sale) => sum + sale.total, 0);
      const pointsIssued = (historyData || []).filter(h => h.type === 'earned').reduce((sum, h) => sum + h.points, 0);
      const prizesRedeemed = (historyData || []).filter(h => h.type === 'redeemed').length;

      setStats({
        salesToday,
        newCustomers: customersCount || 0,
        pointsIssued,
        prizesRedeemed,
      });

      setLoading(false);
    };

    fetchStats();
  }, []);
  
  const displayStats = [
    {
      title: 'Vendas Hoje',
      value: `R$ ${stats.salesToday.toFixed(2)}`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01" />
        </svg>
      ),
      color: 'bg-green-600',
    },
    {
      title: 'Novos Clientes',
      value: `${stats.newCustomers}`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      ),
      color: 'bg-blue-600',
    },
    {
      title: 'Pontos Emitidos',
      value: `${stats.pointsIssued}`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      ),
      color: 'bg-yellow-500',
    },
    {
      title: 'Prêmios Resgatados',
      value: `${stats.prizesRedeemed}`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      ),
      color: 'bg-red-600',
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-4xl font-bold text-white mb-8">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {displayStats.map((stat) => (
          <DashboardCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            color={stat.color}
          />
        ))}
      </div>
      <div className="mt-10 bg-dark-accent p-6 rounded-xl shadow-lg">
          <h2 className="text-xl font-semibold text-white mb-4">Atividade Recente</h2>
          {/* This would be a list of recent sales or redemptions */}
          <p className="text-gray-400">Nenhuma atividade recente para exibir.</p>
      </div>
    </div>
  );
};

export default DashboardPage;