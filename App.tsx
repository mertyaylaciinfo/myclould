import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { FileList } from './components/FileList';
import { FilePreviewModal } from './components/FilePreviewModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { storageService } from './services/storageService';
import { DriveItem, Breadcrumb } from './types';
import { Search, LayoutGrid, List as ListIcon, ChevronRight, Info, Loader2, UploadCloud, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

// Toast Component
const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error', onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000); 
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border animate-in slide-in-from-top-5 duration-300 ${
      type === 'success' ? 'bg-white border-green-100 text-green-700' : 'bg-white border-red-100 text-red-700'
    }`}>
      {type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
      <span className="font-medium text-sm max-w-xs break-words">{message}</span>
      <button onClick={onClose} className="ml-2 hover:opacity-70"><XCircle className="w-4 h-4" /></button>
    </div>
  );
};

const App: React.FC = () => {
  // State
  const [items, setItems] = useState<DriveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([{ id: null, name: 'Sürücüm' }]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<DriveItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [activeTab, setActiveTab] = useState<'drive' | 'recent' | 'starred' | 'trash'>('drive');
  
  // Modals State
  const [previewItem, setPreviewItem] = useState<DriveItem | null>(null);
  const [deleteModal, setDeleteModal] = useState<{isOpen: boolean, itemId: string | null}>({
    isOpen: false,
    itemId: null
  });
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch Items Logic
  const fetchItems = useCallback(async () => {
    setLoading(true);
    setSelectedItem(null); // Clear selection on fetch
    try {
      let data: DriveItem[] = [];
      
      if (searchQuery) {
          data = await storageService.searchItems(searchQuery);
      } else {
          // Tab based fetching
          switch (activeTab) {
            case 'drive':
              data = await storageService.getItems(currentFolderId);
              break;
            case 'recent':
              data = await storageService.getRecentItems();
              break;
            case 'starred':
            case 'trash':
              // Şimdilik boş liste döndürelim (DB desteği olmadığı için)
              data = [];
              break;
            default:
              data = await storageService.getItems(currentFolderId);
          }
      }
      setItems(data);
    } catch (error: any) {
      console.error("Failed to fetch items", error);
      const errorMessage = error.message || error.toString();
      showToast(`Veri alınamadı: ${errorMessage}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [currentFolderId, searchQuery, activeTab]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Helpers
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  // Handlers
  const handleTabChange = (tab: 'drive' | 'recent' | 'starred' | 'trash') => {
    setActiveTab(tab);
    setSearchQuery('');
    // "Sürücüm" sekmesine geçince ana dizine dön, diğerlerinde breadcrumb önemsiz
    if (tab === 'drive') {
      setCurrentFolderId(null);
      setBreadcrumbs([{ id: null, name: 'Sürücüm' }]);
    }
  };

  const handleFolderClick = (folderId: string, folderName: string) => {
    if (activeTab !== 'drive') return; // Sadece sürücüm modunda klasörlere girilebilir
    setCurrentFolderId(folderId);
    setBreadcrumbs(prev => [...prev, { id: folderId, name: folderName }]);
    setSearchQuery(''); 
    setSelectedItem(null);
  };

  const handleBreadcrumbClick = (index: number) => {
    if (activeTab !== 'drive') {
      setActiveTab('drive');
      setCurrentFolderId(null);
      setBreadcrumbs([{ id: null, name: 'Sürücüm' }]);
      return;
    }
    const target = breadcrumbs[index];
    setCurrentFolderId(target.id);
    setBreadcrumbs(prev => prev.slice(0, index + 1));
    setSearchQuery('');
    setSelectedItem(null);
  };

  const processUpload = async (file: File) => {
    try {
      setLoading(true);
      // Eğer 'En Son' sekmesindeysek, ana klasöre yükle
      const targetFolder = activeTab === 'drive' ? currentFolderId : null;
      await storageService.uploadFile(file, targetFolder);
      await fetchItems();
      showToast(`${file.name} başarıyla yüklendi`, 'success');
    } catch (error: any) {
      console.error(error);
      showToast(`Yükleme hatası: ${error.message || "Bilinmeyen hata"}`, 'error');
      setLoading(false);
    }
  };

  const handleUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        processUpload(file);
      }
    };
    input.click();
  };

  const handleCreateFolder = async () => {
    const name = prompt("Klasör Adı:", "Yeni Klasör");
    if (name) {
      try {
        setLoading(true);
        const targetFolder = activeTab === 'drive' ? currentFolderId : null;
        await storageService.createFolder(name, targetFolder);
        // Eğer sürücüm modunda değilsek, sürücüme geç ki klasörü görsün
        if (activeTab !== 'drive') {
           setActiveTab('drive');
           setCurrentFolderId(targetFolder);
        } else {
           await fetchItems();
        }
        showToast("Klasör oluşturuldu", 'success');
      } catch (error: any) {
        showToast(`Klasör oluşturulamadı: ${error.message}`, 'error');
        setLoading(false);
      }
    }
  };

  // Open the modal instead of window.confirm
  const handleRequestDelete = (id: string) => {
      setDeleteModal({ isOpen: true, itemId: id });
  };

  // Perform the actual delete
  const handleConfirmDelete = async () => {
      const id = deleteModal.itemId;
      if (!id) return;

      try {
        setIsDeleting(true);
        await storageService.deleteItem(id);
        
        // Modal'ı kapat
        setDeleteModal({ isOpen: false, itemId: null });
        
        // Listeyi güncelle
        await fetchItems();
        setSelectedItem(null);
        showToast("Öğe silindi", 'success');
      } catch (error: any) {
        showToast(`Silme başarısız: ${error.message}`, 'error');
      } finally {
        setIsDeleting(false);
      }
  };

  const handleDownload = async (item: DriveItem) => {
      if (!item.url) return;
      
      showToast('İndirme başlatılıyor...', 'success');
      
      try {
          // Fetch the file as a blob to force download instead of just opening in tab
          const response = await fetch(item.url);
          if (!response.ok) throw new Error('Dosya indirilemedi');
          
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = item.name; // This suggests the filename to the browser
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
      } catch (error) {
          console.error("Download error:", error);
          // Fallback: Open in new tab if fetch fails (CORS issues etc)
          window.open(item.url, '_blank');
      }
  };

  const handlePreview = (item: DriveItem) => {
      setPreviewItem(item);
  };

  // Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files) as File[];
    if (files.length > 0) {
      setLoading(true);
      const targetFolder = activeTab === 'drive' ? currentFolderId : null;
      for (const file of files) {
        await storageService.uploadFile(file, targetFolder);
      }
      await fetchItems();
      showToast(`${files.length} dosya yüklendi`, 'success');
    }
  };

  // Header Title based on Tab
  const getHeaderTitle = () => {
    if (searchQuery) return 'Arama Sonuçları';
    switch (activeTab) {
      case 'recent': return 'En Son';
      case 'starred': return 'Yıldızlı';
      case 'trash': return 'Çöp Kutusu';
      default: return 'Dosyalar';
    }
  };

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-800 font-sans overflow-hidden">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <FilePreviewModal 
        item={previewItem} 
        isOpen={!!previewItem} 
        onClose={() => setPreviewItem(null)} 
        onDownload={handleDownload}
      />

      <ConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Silme Onayı"
        message="Bu öğeyi silmek istediğinize emin misiniz? Eğer bu bir klasörse, içindeki tüm dosyalar da kalıcı olarak silinecektir."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, itemId: null })}
        isLoading={isDeleting}
      />

      <Sidebar 
        onUploadClick={handleUpload}
        onCreateFolderClick={handleCreateFolder}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />
      
      <main 
        className="flex-1 flex flex-col min-w-0 relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Drag Overlay */}
        {isDragging && (
          <div className="absolute inset-0 bg-primary/10 border-4 border-dashed border-primary z-50 flex items-center justify-center backdrop-blur-sm transition-all m-4 rounded-xl">
             <div className="flex flex-col items-center text-primary animate-bounce">
                <UploadCloud className="w-16 h-16 mb-4" />
                <span className="text-xl font-semibold">Dosyaları buraya bırakın</span>
             </div>
          </div>
        )}

        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-6 justify-between flex-shrink-0 z-10">
          
          {/* Search Bar */}
          <div className="flex-1 max-w-2xl relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-lg leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors sm:text-sm"
              placeholder="Drive'da ara"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center ml-4 space-x-4">
             <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center font-bold">
                 K
             </div>
          </div>
        </header>

        {/* Toolbar & Breadcrumbs */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 bg-white">
          <nav className="flex items-center text-sm text-slate-500 overflow-hidden">
             {activeTab === 'drive' && !searchQuery ? (
               breadcrumbs.map((crumb, index) => (
                 <React.Fragment key={crumb.id || 'root'}>
                   {index > 0 && <ChevronRight className="w-4 h-4 mx-1 text-slate-300" />}
                   <button 
                      onClick={() => handleBreadcrumbClick(index)}
                      className={`hover:bg-slate-100 px-2 py-1 rounded transition-colors ${index === breadcrumbs.length - 1 ? 'text-slate-800 font-semibold' : ''}`}
                   >
                     {crumb.name}
                   </button>
                 </React.Fragment>
               ))
             ) : (
                <span className="font-semibold text-slate-800">{getHeaderTitle()}</span>
             )}
          </nav>

          <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1">
             <button 
               onClick={() => setViewMode('list')}
               className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-slate-100 text-primary' : 'text-slate-500 hover:text-slate-700'}`}
             >
               <ListIcon className="w-4 h-4" />
             </button>
             <button 
               onClick={() => setViewMode('grid')}
               className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-slate-100 text-primary' : 'text-slate-500 hover:text-slate-700'}`}
             >
               <LayoutGrid className="w-4 h-4" />
             </button>
             <div className="w-px h-4 bg-slate-200 mx-1"></div>
             <button className="p-1.5 rounded text-slate-500 hover:text-slate-700">
                <Info className="w-4 h-4" />
             </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6" onClick={() => setSelectedItem(null)}>
           <h2 className="text-sm font-medium text-slate-500 mb-4 uppercase tracking-wider">
              {getHeaderTitle()}
           </h2>
           
           {loading ? (
             <div className="flex justify-center items-center h-40">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
             </div>
           ) : items.length > 0 ? (
             <FileList 
                items={items} 
                viewMode={viewMode} 
                onFolderClick={handleFolderClick}
                onItemSelect={(item) => setSelectedItem(item)}
                selectedItemId={selectedItem?.id || null}
                onDelete={handleRequestDelete}
                onDownload={handleDownload}
                onPreview={handlePreview}
             />
           ) : (
             <div className="flex flex-col items-center justify-center h-64 text-slate-400">
               <UploadCloud className="w-16 h-16 mb-4 opacity-20" />
               <p>Burada hiç dosya yok</p>
               {activeTab === 'starred' && <p className="text-xs mt-2">Yıldızlı özelliği henüz aktif değil.</p>}
               {activeTab === 'trash' && <p className="text-xs mt-2">Çöp kutusu boş.</p>}
             </div>
           )}
        </div>
      </main>
    </div>
  );
};

export default App;