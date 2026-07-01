import React from 'react';
import Navigation from '@/components/Navigation';
import Dashboard from '@/components/Dashboard';
import CitizenInterface from '@/components/CitizenInterface';
import { useAppStore } from '@/store/useAppStore';

const Index = () => {
  const { currentView } = useAppStore();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      {currentView === 'dashboard' ? <Dashboard /> : <CitizenInterface />}
    </div>
  );
};

export default Index;
