import React from 'react';
import { X, Download, FileText, AlertCircle } from 'lucide-react';
import { DriveItem, FileType } from '../types';

interface FilePreviewModalProps {
  item: DriveItem | null;
  isOpen: boolean;
  onClose: () => void;
  onDownload: (item: DriveItem) => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ item, isOpen, onClose, onDownload }) => {
  if (!isOpen || !item) return null;

  const renderContent = () => {
    switch (item.type) {
      case FileType.IMAGE:
        return (
          <img 
            src={item.url} 
            alt={item.name} 
            className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl" 
          />
        );
      case FileType.VIDEO:
        return (
          <video 
            controls 
            autoPlay 
            className="max-w-full max-h-[80vh] rounded-lg shadow-2xl"
          >
            <source src={item.url} type="video/mp4" />
            Tarayıcınız bu videoyu desteklemiyor.
          </video>
        );
      case FileType.PDF:
        return (
          <iframe 
            src={item.url} 
            className="w-full h-[80vh] rounded-lg shadow-2xl bg-white" 
            title={item.name}
          />
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-lg text-center max-w-md mx-auto">
            <FileText className="w-20 h-20 text-slate-300 mb-4" />
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Önizleme Kullanılamıyor</h3>
            <p className="text-slate-500 mb-6">Bu dosya türü tarayıcıda görüntülenemez. İçeriği görmek için dosyayı indirin.</p>
            <button
               onClick={() => onDownload(item)}
               className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Download className="w-5 h-5" />
              Dosyayı İndir
            </button>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      {/* Container */}
      <div className="relative w-full max-w-6xl flex flex-col items-center z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header (Close & Title) */}
        <div className="absolute top-0 right-0 -mt-12 flex items-center gap-4 w-full justify-between px-2">
           <h2 className="text-white font-medium text-lg truncate drop-shadow-md">{item.name}</h2>
           <div className="flex gap-2">
             <button 
                onClick={() => onDownload(item)}
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
                title="İndir"
             >
                <Download className="w-6 h-6" />
             </button>
             <button 
                onClick={onClose}
                className="p-2 bg-white/10 hover:bg-red-500/80 text-white rounded-full transition-colors backdrop-blur-md"
                title="Kapat"
             >
                <X className="w-6 h-6" />
             </button>
           </div>
        </div>

        {/* Content */}
        <div className="w-full flex justify-center items-center">
           {renderContent()}
        </div>
      </div>
    </div>
  );
};