import React from 'react';

interface DashboardCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}

const DashboardCard: React.FC<DashboardCardProps> = ({ title, value, icon, color }) => {
  return (
    <div className="bg-dark-accent p-6 rounded-xl shadow-lg transition-transform hover:scale-105">
      <div className="flex items-center">
        <div className={`p-4 rounded-lg ${color}`}>
          {icon}
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-400">{title}</p>
          <p className="text-3xl font-extrabold text-white">{value}</p>
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;