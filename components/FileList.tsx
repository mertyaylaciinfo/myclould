import React from 'react';
import { Folder, FileText, Image as ImageIcon, File, Film, Download, Trash2 } from 'lucide-react';
import { DriveItem, FileType } from '../types';

interface FileListProps {
  items: DriveItem[];
  viewMode: 'grid' | 'list';
  onFolderClick: (folderId: string, folderName: string) => void;
  onItemSelect: (item: DriveItem) => void;
  selectedItemId: string | null;
  onDelete: (id: string) => void;
  onDownload: (item: DriveItem) => void;
  onPreview: (item: DriveItem) => void;
}

export const FileList: React.FC<FileListProps> = ({ 
  items, 
  viewMode, 
  onFolderClick, 
  onItemSelect,
  selectedItemId,
  onDelete,
  onDownload,
  onPreview
}) => {
  const getIcon = (type: FileType) => {
    switch (type) {
      case FileType.FOLDER: return <Folder className="w-10 h-10 text-slate-500 fill-slate-200" />;
      case FileType.IMAGE: return <ImageIcon className="w-10 h-10 text-purple-500" />;
      case FileType.PDF: return <FileText className="w-10 h-10 text-red-500" />;
      case FileType.VIDEO: return <Film className="w-10 h-10 text-pink-500" />;
      default: return <File className="w-10 h-10 text-blue-500" />;
    }
  };

  const getSmallIcon = (type: FileType) => {
      switch (type) {
        case FileType.FOLDER: return <Folder className="w-5 h-5 text-slate-500 fill-slate-200" />;
        default: return <File className="w-5 h-5 text-slate-500" />;
      }
  };

  const handleDoubleClick = (item: DriveItem) => {
    if (item.type === FileType.FOLDER) {
        onFolderClick(item.id, item.name);
    } else {
        onPreview(item);
    }
  }

  // Handle delete click safely
  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
      e.stopPropagation(); // Prevent parent click
      e.preventDefault(); // Prevent default behavior
      onDelete(id);
  };

  const handleDownloadClick = (e: React.MouseEvent, item: DriveItem) => {
      e.stopPropagation();
      e.preventDefault();
      onDownload(item);
  };

  if (items.length === 0) {
      return (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <Folder className="w-16 h-16 mb-4 opacity-20" />
              <p>Bu klasör boş</p>
          </div>
      )
  }

  if (viewMode === 'list') {
    return (
      <div className="w-full bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden pb-24">
        <table className="w-full text-sm text-left text-slate-600">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">İsim</th>
              <th className="px-6 py-3 font-medium">Sahibi</th>
              <th className="px-6 py-3 font-medium">Son Düzenleme</th>
              <th className="px-6 py-3 font-medium">Boyut</th>
              <th className="px-6 py-3 font-medium text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr 
                key={item.id} 
                onClick={() => onItemSelect(item)}
                onDoubleClick={() => handleDoubleClick(item)}
                className={`border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors ${
                    selectedItemId === item.id ? 'bg-blue-50 hover:bg-blue-100' : ''
                }`}
              >
                <td className="px-6 py-4 font-medium text-slate-900 flex items-center gap-3">
                    {getSmallIcon(item.type)}
                    {item.name}
                </td>
                <td className="px-6 py-4">Ben</td>
                <td className="px-6 py-4">{item.updatedAt}</td>
                <td className="px-6 py-4">{item.size || '-'}</td>
                <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 relative z-10">
                         {item.type !== FileType.FOLDER && (
                            <button 
                                onClick={(e) => handleDownloadClick(e, item)}
                                className="p-2 hover:bg-slate-200 rounded-full text-slate-400 hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
                                title="İndir"
                            >
                                <Download className="w-4 h-4" />
                            </button>
                        )}
                        <button 
                            onClick={(e) => handleDeleteClick(e, item.id)}
                            className="p-2 hover:bg-red-50 rounded-full text-slate-400 hover:text-red-500 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                            title="Sil"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // Grid View
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pb-24">
      {items.map((item) => (
        <div
          key={item.id}
          onClick={() => onItemSelect(item)}
          onDoubleClick={() => handleDoubleClick(item)}
          className={`group relative p-4 bg-white border rounded-xl hover:shadow-md cursor-pointer transition-all flex flex-col items-center justify-between aspect-[4/3] ${
            selectedItemId === item.id 
                ? 'border-primary ring-1 ring-primary bg-blue-50/30' 
                : 'border-slate-200'
          }`}
        >
          <div className="flex-1 flex items-center justify-center w-full overflow-hidden pointer-events-none">
            {item.thumbnail ? (
                <img src={item.thumbnail} alt={item.name} className="w-full h-full object-cover rounded-lg opacity-90 group-hover:opacity-100" />
            ) : (
                getIcon(item.type)
            )}
          </div>
          <div className="w-full mt-3 flex items-center justify-between pointer-events-none">
            <span className="text-sm text-slate-700 truncate font-medium flex-1 mr-2">{item.name}</span>
          </div>

          {/* Action Buttons Overlay for Grid */}
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm rounded-lg p-1 shadow-sm z-20">
             {item.type !== FileType.FOLDER && (
                <button 
                    onClick={(e) => handleDownloadClick(e, item)}
                    className="p-2 hover:bg-slate-200 rounded text-slate-500 hover:text-primary"
                    title="İndir"
                >
                    <Download className="w-4 h-4" />
                </button>
             )}
             <button 
                onClick={(e) => handleDeleteClick(e, item.id)}
                className="p-2 hover:bg-red-50 rounded text-slate-500 hover:text-red-500"
                title="Sil"
             >
                <Trash2 className="w-4 h-4" />
             </button>
          </div>
        </div>
      ))}
    </div>
  );
};