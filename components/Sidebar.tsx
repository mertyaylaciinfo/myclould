import React, { useState } from 'react';
import { HardDrive, Clock, Trash2, Cloud, Star, Plus } from 'lucide-react';

interface SidebarProps {
  onUploadClick: () => void;
  onCreateFolderClick: () => void;
  activeTab: string;
  onTabChange: (tab: 'drive' | 'recent' | 'starred' | 'trash') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  onUploadClick, 
  onCreateFolderClick,
  activeTab,
  onTabChange
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <div className="w-64 bg-slate-50 border-r border-slate-200 flex flex-col h-full flex-shrink-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Cloud className="w-8 h-8 text-primary" />
          <span>Bulut</span>
        </h1>
      </div>

      <div className="px-4 mb-6">
        <div className="relative">
           <button 
             onClick={() => setIsDropdownOpen(!isDropdownOpen)}
             className={`w-full bg-white text-slate-700 shadow-sm border border-slate-300 hover:shadow-md transition-all rounded-full py-3 px-6 flex items-center justify-center gap-2 font-medium ${isDropdownOpen ? 'ring-2 ring-primary/20 border-primary' : ''}`}
           >
            <Plus className="w-5 h-5 text-primary" />
            <span>Yeni Ekle</span>
          </button>
          
          {/* Click-based Dropdown */}
          {isDropdownOpen && (
            <>
              {/* Invisible backdrop to close menu when clicking outside */}
              <div className="fixed inset-0 z-10" onClick={() => setIsDropdownOpen(false)}></div>
              
              <div className="absolute top-full left-0 w-full bg-white shadow-lg rounded-lg mt-2 border border-slate-100 z-20 p-2 animate-in fade-in zoom-in-95 duration-100">
                 <button 
                    onClick={() => {
                      onUploadClick();
                      setIsDropdownOpen(false);
                    }} 
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 rounded text-sm text-slate-700 flex items-center gap-2"
                 >
                   Dosya Yükle
                 </button>
                 <button 
                    onClick={() => {
                      onCreateFolderClick();
                      setIsDropdownOpen(false);
                    }} 
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 rounded text-sm text-slate-700 flex items-center gap-2"
                 >
                   Klasör Oluştur
                 </button>
              </div>
            </>
          )}
        </div>
      </div>

      <nav className="flex-1 px-2 space-y-1">
        <NavItem 
          icon={<HardDrive size={20} />} 
          label="Sürücüm" 
          active={activeTab === 'drive'} 
          onClick={() => onTabChange('drive')}
        />
        <NavItem 
          icon={<Clock size={20} />} 
          label="En Son" 
          active={activeTab === 'recent'} 
          onClick={() => onTabChange('recent')}
        />
        <NavItem 
          icon={<Star size={20} />} 
          label="Yıldızlı" 
          active={activeTab === 'starred'} 
          onClick={() => onTabChange('starred')}
        />
        <NavItem 
          icon={<Trash2 size={20} />} 
          label="Çöp Kutusu" 
          active={activeTab === 'trash'} 
          onClick={() => onTabChange('trash')}
        />
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="mb-2 flex justify-between text-xs text-slate-500">
          <span>Depolama</span>
          <span>75%</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2">
          <div className="bg-primary h-2 rounded-full" style={{ width: '75%' }}></div>
        </div>
        <p className="text-xs text-slate-500 mt-2">15 GB / 20 GB kullanılıyor</p>
      </div>
    </div>
  );
};

const NavItem: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  active?: boolean;
  onClick: () => void;
}> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-r-full text-sm font-medium transition-colors ${
      active
        ? 'bg-blue-50 text-primary border-l-4 border-primary'
        : 'text-slate-600 hover:bg-slate-100 border-l-4 border-transparent'
    }`}
  >
    {icon}
    {label}
  </button>
);