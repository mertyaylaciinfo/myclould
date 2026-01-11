import { createClient } from '@supabase/supabase-js';
import { DriveItem, FileType } from '../types';

// Supabase Yapılandırması
const supabaseUrl = 'https://vnlyhqhzqtdkjllpuyjk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZubHlocWh6cXRka2psbHB1eWprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3MzA4NjIsImV4cCI6MjA4MzMwNjg2Mn0.oAikHwU_uycayudLjswbSdEymkvOhW1Zy--KbnFl5-U';
const supabase = createClient(supabaseUrl, supabaseKey);

export const storageService = {
  /**
   * Klasör içeriğini getirir
   */
  getItems: async (parentId: string | null): Promise<DriveItem[]> => {
    let query = supabase
      .from('drive_items')
      .select('*')
      .order('created_at', { ascending: false }); // En yeniler üstte

    if (parentId) {
      query = query.eq('parent_id', parentId);
    } else {
      query = query.is('parent_id', null);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Supabase hatası:', error);
      throw error;
    }

    // Klasörleri en başa alacak şekilde sıralama yapalım
    const sortedData = (data || []).sort((a: any, b: any) => {
       if (a.type === FileType.FOLDER && b.type !== FileType.FOLDER) return -1;
       if (a.type !== FileType.FOLDER && b.type === FileType.FOLDER) return 1;
       return 0;
    });

    return sortedData.map((item: any) => ({
      id: item.id,
      name: item.name,
      type: item.type as FileType,
      parentId: item.parent_id,
      size: item.size,
      updatedAt: new Date(item.created_at).toLocaleDateString('tr-TR'),
      url: item.url,
      thumbnail: item.thumbnail
    }));
  },

  /**
   * En son eklenen dosyaları getirir (Klasör yapısından bağımsız)
   */
  getRecentItems: async (): Promise<DriveItem[]> => {
    const { data, error } = await supabase
      .from('drive_items')
      .select('*')
      .neq('type', FileType.FOLDER) // Klasörleri hariç tut, sadece dosya
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    return (data || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      type: item.type as FileType,
      parentId: item.parent_id,
      size: item.size,
      updatedAt: new Date(item.created_at).toLocaleDateString('tr-TR'),
      url: item.url,
      thumbnail: item.thumbnail
    }));
  },

  /**
   * Yeni klasör oluşturur
   */
  createFolder: async (name: string, parentId: string | null): Promise<DriveItem> => {
    const { data, error } = await supabase
      .from('drive_items')
      .insert({
        name,
        type: FileType.FOLDER,
        parent_id: parentId,
        size: '-',
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      type: data.type as FileType,
      parentId: data.parent_id,
      size: data.size,
      updatedAt: new Date(data.created_at).toLocaleDateString('tr-TR')
    };
  },

  /**
   * Dosya yükler
   */
  uploadFile: async (file: File, parentId: string | null): Promise<DriveItem> => {
    // 1. Storage'a yükle
    // Dosya adını benzersiz yapmak için timestamp ekliyoruz
    const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    
    const { error: uploadError } = await supabase.storage
      .from('files')
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    // 2. Public URL al
    const { data: { publicUrl } } = supabase.storage
      .from('files')
      .getPublicUrl(fileName);

    // 3. Veritabanına kaydet
    let type = FileType.DOCUMENT;
    if (file.type.startsWith('image/')) type = FileType.IMAGE;
    else if (file.type === 'application/pdf') type = FileType.PDF;
    else if (file.type.startsWith('video/')) type = FileType.VIDEO;
    else if (type === FileType.DOCUMENT && !file.name.includes('.')) type = FileType.FOLDER; // Fallback

    const { data, error: dbError } = await supabase
      .from('drive_items')
      .insert({
        name: file.name,
        type,
        parent_id: parentId,
        size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
        url: publicUrl,
        thumbnail: file.type.startsWith('image/') ? publicUrl : undefined
      })
      .select()
      .single();

    if (dbError) throw dbError;

    return {
      id: data.id,
      name: data.name,
      type: data.type as FileType,
      parentId: data.parent_id,
      size: data.size,
      updatedAt: new Date(data.created_at).toLocaleDateString('tr-TR'),
      url: data.url,
      thumbnail: data.thumbnail
    };
  },

  /**
   * Dosya/Klasör siler (Recursive)
   * Klasör silinirken önce içindekileri siler.
   */
  deleteItem: async (id: string): Promise<void> => {
    // 1. Önce silinecek öğenin bilgilerini al
    const { data: item, error: fetchError } = await supabase
      .from('drive_items')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    // 2. Eğer klasör ise, önce içindeki çocukları sil (Recursive Delete)
    if (item.type === FileType.FOLDER) {
        const { data: children } = await supabase
            .from('drive_items')
            .select('id')
            .eq('parent_id', id);

        if (children && children.length > 0) {
            // Promise.all ile paralel silme işlemi
            await Promise.all(children.map(child => storageService.deleteItem(child.id)));
        }
    } else if (item.url) {
        // 3. Eğer dosya ise, Storage'dan fiziksel olarak sil
        try {
            const urlObj = new URL(item.url);
            // URL yapısı: .../files/DOSYA_ADI
            const pathParts = urlObj.pathname.split('/files/');
            if (pathParts.length > 1) {
                 const filePath = decodeURIComponent(pathParts[1]);
                 await supabase.storage.from('files').remove([filePath]);
            }
        } catch (e) {
            console.warn("Storage silme hatası (URL parse):", e);
        }
    }

    // 4. Veritabanından kaydı sil
    const { error } = await supabase
      .from('drive_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
  
  /**
   * Arama
   */
  searchItems: async (query: string): Promise<DriveItem[]> => {
    const { data, error } = await supabase
      .from('drive_items')
      .select('*')
      .ilike('name', `%${query}%`);

    if (error) throw error;

    return (data || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      type: item.type as FileType,
      parentId: item.parent_id,
      size: item.size,
      updatedAt: new Date(item.created_at).toLocaleDateString('tr-TR'),
      url: item.url,
      thumbnail: item.thumbnail
    }));
  }
};