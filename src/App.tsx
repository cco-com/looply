import { useState } from 'react';
import { ViewState } from './types';
import { Login, CreateAccount } from './components/Auth';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { Plan, TokenBoards } from './components/ChildCare';
import { Report } from './components/Analytics';
import { VideoRecords, FindMyChild } from './components/MediaAndLocation';
import { CommunityMessages } from './components/Communication';
import { Calendar, Marketplace, Billing, Support, Settings } from './components/Misc';
import { ParentProfile } from './components/ParentProfile';
import ChildPortal from './ChildPortal/ChildPortal';
import { LanguageProvider } from './shared/LanguageContext';
import { SharedDataProvider } from './shared/SharedData';
import { NotificationProvider } from './shared/NotificationContext';
import { NotificationToast } from './components/NotificationToast';
import WelcomeScreen from './portals/Selection/WelcomeScreen';
import PortalSelection from './portals/Selection/PortalSelection';
import FamilySelection from './portals/Selection/FamilySelection';
import ChildWelcome from './portals/Child/ChildWelcome';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  // Very first page that appears when launching the app is 'welcome'
  const [currentView, setCurrentView] = useState<ViewState>('welcome');

  const handleLogin = () => {
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setCurrentView('welcome');
  };

  // Render Authentication and Selection Views
  const renderSelectionAndAuth = () => {
    switch (currentView) {
      case 'welcome':
        return <div key="welcome" className="page-transition-enter"><WelcomeScreen onNavigate={setCurrentView} /></div>;
      case 'portal-selection':
        return <div key="portal-selection" className="page-transition-enter"><PortalSelection onNavigate={setCurrentView} /></div>;
      case 'family-selection':
        return <div key="family-selection" className="page-transition-enter"><FamilySelection onNavigate={setCurrentView} /></div>;
      case 'child-welcome':
        return <div key="child-welcome" className="page-transition-enter"><ChildWelcome onNavigate={setCurrentView} /></div>;
      case 'login':
        return <div key="login" className="page-transition-enter"><Login onLogin={handleLogin} onNavigate={setCurrentView} /></div>;
      case 'register':
        return <div key="register" className="page-transition-enter"><CreateAccount onNavigate={setCurrentView} /></div>;
      case 'child-portal':
        return <div key="child-portal" className="page-transition-enter"><ChildPortal onLogout={handleLogout} /></div>;
      default:
        return null; // Fallthrough to Authenticated Shell
    }
  };

  // Render Authenticated Shell & Views
  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return <Dashboard onNavigate={setCurrentView} />;
      case 'plan': return <Plan />;
      case 'token-boards': return <TokenBoards />;
      
      case 'report': return <Report />;
      case 'video-records': return <VideoRecords />;
      case 'find-my-child': return <FindMyChild />;
      case 'community-messages': return <CommunityMessages />;
      case 'calendar': return <Calendar />;
      case 'marketplace': return <Marketplace />;
      case 'billing': return <Billing />;
      case 'support': return <Support />;
      case 'settings': return <ParentProfile onBack={() => setCurrentView('dashboard')} />;
      default: return <Dashboard onNavigate={setCurrentView} />;
    }
  };

  return (
    <ErrorBoundary>
      <LanguageProvider>
        <NotificationProvider>
          <SharedDataProvider>
            {renderSelectionAndAuth() || (
              <Layout 
                currentView={currentView} 
                onNavigate={setCurrentView} 
                onLogout={handleLogout}
              >
                {renderView()}
              </Layout>
            )}
            <NotificationToast onNavigate={setCurrentView} />
          </SharedDataProvider>
        </NotificationProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
