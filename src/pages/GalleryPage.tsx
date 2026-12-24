import React, { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export const GalleryPage: React.FC = () => {
  const [photos, setPhotos] = useState<any[]>([]);
  const [published, setPublished] = useState(false);

  useEffect(() => {
    supabase
      .from('event_settings')
      .select('photos_published')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.photos_published) {
          setPublished(true);
          supabase.from('photos').select('*').then(({ data: p }) => {
            if (p) setPhotos(p);
          });
        }
      });
  }, []);

  return (
    <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Memórias</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-ivory mb-8">Galeria de Fotografias</h1>

        {!published || photos.length === 0 ? (
          <div className="gala-card rounded-2xl p-12 max-w-xl mx-auto">
            <Camera className="w-12 h-12 text-gold mx-auto mb-4" />
            <h2 className="font-serif text-2xl text-ivory mb-2">Disponível após o evento</h2>
            <p className="text-sm text-ivory/70 leading-relaxed">
              As fotografias oficiais do Baile de Finalistas 2027 serão publicadas nesta secção após a celebração, respeitando as autorizações de privacidade dos participantes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {photos.map((photo) => (
              <div key={photo.id} className="gala-card rounded-xl overflow-hidden">
                <img src={photo.storage_path} alt={photo.caption || 'Baile 2027'} className="w-full h-64 object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
