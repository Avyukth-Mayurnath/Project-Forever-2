import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { uploadPhoto } from '@/lib/storage';
import { toErrorMessage } from '@/lib/useAsync';
import type { Collection } from '@/lib/types';
import { Modal } from '@/components/ui';
import { Images, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

const TRIP_DETAILS: Record<string, { title: string; location: string }> = {
  'new-zealand-2026': { title: 'New Zealand 2026', location: 'New Zealand' },
  'india-2026': { title: 'India 2026', location: 'India' },
  'cambodia-2026': { title: 'Cambodia 2026', location: 'Cambodia' },
};

function filenameTitle(name: string) {
  const base = name.replace(/\\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\\s+/g, ' ').trim();
  return base ? `Photo — ${base.slice(0, 105)}` : 'Family photograph';
}

async function extractImagesFromZip(zip: File): Promise<File[]> {
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const images: File[] = [];
  let offset = 0;

  while (offset + 30 <= bytes.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) break;
    const flags = view.getUint16(offset + 6, true);
    const method = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    if (flags & 0x08) throw new Error('This ZIP uses data descriptors. Please re-save it as a standard ZIP archive.');
    const nameStart = offset + 30;
    const name = new TextDecoder().decode(bytes.slice(nameStart, nameStart + nameLength));
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) throw new Error('The ZIP archive appears to be incomplete.');
    if (!name.endsWith('/') && /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(name)) {
      const compressed = bytes.slice(dataStart, dataEnd);
      let imageBytes: Uint8Array;
      if (method === 0) imageBytes = compressed;
      else if (method === 8) {
        if (!('DecompressionStream' in window)) throw new Error('This browser cannot unpack ZIP files. Choose the extracted images instead.');
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat));
        imageBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } else throw new Error('The ZIP contains an unsupported compression method.');
      const mime = name.toLowerCase().endsWith('.png') ? 'image/png'
        : name.toLowerCase().endsWith('.webp') ? 'image/webp'
        : name.toLowerCase().endsWith('.gif') ? 'image/gif'
        : name.toLowerCase().endsWith('.bmp') ? 'image/bmp'
        : name.toLowerCase().endsWith('.avif') ? 'image/avif' : 'image/jpeg';
      images.push(new File([imageBytes], name.split('/').pop() || 'family-photo.jpg', { type: mime }));
    }
    offset = dataEnd;
  }
  if (images.length === 0) throw new Error('No supported image files were found in that ZIP.');
  return images;
}

async function photoDataUrlForAI(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Could not prepare this image for AI.')), 'image/jpeg', 0.82);
    });
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this photo.'));
      reader.onerror = () => reject(new Error('Could not read this photo.'));
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    if (file.size <= 4 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this photo.'));
        reader.onerror = () => reject(new Error('Could not read this photo.'));
        reader.readAsDataURL(file);
      });
    }
    throw error;
  }
}

export default function BulkPhotoUpload({
  open,
  onClose,
  collections,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  collections: Collection[];
  onUploaded: () => void;
}) {
  const { profile } = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [successes, setSuccesses] = useState<string[]>([]);
  const [failures, setFailures] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  function reset() {
    setFiles([]);
    setProgress(0);
    setSuccesses([]);
    setFailures([]);
    setFinished(false);
  }

  async function uploadBatch() {
    if (!profile || files.length === 0 || busy) return;
    setBusy(true);
    setProgress(0);
    setSuccesses([]);
    setFailures([]);
    setFinished(false);

    const uploaded: string[] = [];
    const failed: string[] = [];
    const collectionBySlug = new Map(collections.map((collection) => [collection.slug, collection]));

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      let photoPath: string | null = null;
      try {
        if (!file.type.startsWith('image/')) throw new Error('Not an image file.');
        photoPath = await uploadPhoto(file, profile.family_id);

        let title = filenameTitle(file.name);
        let description = 'Added to the family photo inbox. Ready for review.';
        let tripSlug = 'unsorted';
        let suggestedPlace = 'unsorted';

        try {
          const photoDataUrl = await photoDataUrlForAI(file);
          const { data, error } = await supabase.functions.invoke('forever-ai', {
            body: {
              task: 'photo_caption',
              photoDataUrl,
              message: 'Create a title and caption, and conservatively sort this photo into one of the known 2026 trips only when the visual evidence is strong.',
              history: [],
            },
          });
          if (error) throw error;
          if (typeof data?.title === 'string' && data.title.trim()) title = data.title.trim().slice(0, 120);
          if (typeof data?.caption === 'string' && data.caption.trim()) description = data.caption.trim().slice(0, 600);
          if (typeof data?.suggestedPlace === 'string' && data.suggestedPlace.trim()) { const p = data.suggestedPlace.trim();
            suggestedPlace = p; const nz = ['Queenstown','Milford Sound / Piopiotahi','Lake Tekapo','Christchurch','Dunedin','That Wānaka Tree','Punakaiki Pancake Rocks','International Antarctic Centre','Te Anau','Wānaka','Mount Cook / Aoraki']; const india = ['Kerala','Punal','Sree Padmanabhaswamy Temple','Guruvayur Sri Krishna Temple','Chottanikkara Bhagavathy Temple','Vadakkunnathan Temple','Shirdi','Vijayawada','Kanaka Durga Temple','Panakala Lakshmi Narasimha Swamy Temple, Mangalagiri']; const cambodia = ['Siem Reap','Lotus Silk Farm','Angkor Wat','Ta Prohm','Angkor Thom / Bayon','Banteay Kdei','Kbal Spean / River of Thousand Lingas','Old Market, Siem Reap','Kampong Phluk','Tonlé Sap','Phnom Penh','Royal Palace, Phnom Penh','Silver Pagoda','Kampot','La Plantation Pepper Farm','Battambang','Bamboo Train','Phnom Sampeau','White Elephant Pagoda / Wat Damrey Sor']; if (nz.includes(p) || p === 'New Zealand') tripSlug = 'new-zealand-2026'; else if (india.includes(p) || p === 'India') tripSlug = 'india-2026'; else if (cambodia.includes(p) || p === 'Cambodia') tripSlug = 'cambodia-2026'; }
        } catch {
          description = 'Uploaded successfully. FOREVER AI could not confidently caption or sort this image, so it has been left in the unsorted inbox.';
        }

        const trip = TRIP_DETAILS[tripSlug];
        const collection = trip ? collectionBySlug.get(tripSlug) : undefined;
        const { data: urlData, error: urlError } = await supabase.storage
          .from('family-photos')
          .createSignedUrl(photoPath, 60 * 60 * 12);
        if (urlError) throw urlError;

        const { error: insertError } = await supabase.from('memories').insert({
          family_id: profile.family_id,
          submitted_by: profile.id,
          title,
          description,
          location: trip && collection && typeof data?.suggestedPlace === 'string' && data.suggestedPlace !== 'unsorted' ? data.suggestedPlace : null,
          memory_date: null,
          memory_year: trip && collection ? 2026 : null,
          people: [],
          collection_id: collection?.id ?? null,
          photo_url: urlData.signedUrl,
          photo_path: photoPath,
          status: 'pending',
        });
        if (insertError) throw insertError;
        uploaded.push(file.name);
      } catch (error) {
        if (photoPath) await supabase.storage.from('family-photos').remove([photoPath]);
        failed.push(`${file.name}: ${toErrorMessage(error)}`);
      }
      setProgress(index + 1);
      setSuccesses([...uploaded]);
      setFailures([...failed]);
    }

    setBusy(false);
    setFinished(true);
    if (uploaded.length > 0) onUploaded();
  }

  return (
    <Modal open={open} onClose={() => { if (!busy) onClose(); }} title="The Family Photo Inbox">
      <div className="space-y-4">
        <p className="font-serif text-sm italic text-ivory/65">
          Select multiple photographs or a ZIP archive. FOREVER AI will create a title and caption for each photo, then sort it into New Zealand, India, or Cambodia only when the visual evidence is clear. Uncertain photos stay unsorted.
        </p>
        <label className="block">
          <span className="mb-2 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Choose multiple photographs</span>
          <input
            type="file"
            accept="image/*,.zip,application/zip"
            multiple
            disabled={busy}
            onChange={async (event) => {
              const selected = Array.from(event.target.files ?? []);
              setFinished(false);
              setSuccesses([]);
              setFailures([]);
              try {
                const expanded: File[] = [];
                for (const item of selected) {
                  if (item.name.toLowerCase().endsWith('.zip')) expanded.push(...await extractImagesFromZip(item));
                  else expanded.push(item);
                }
                setFiles(expanded);
              } catch (error) {
                setFiles([]);
                setFailures([toErrorMessage(error)]);
              }
            }}
            className="w-full font-sans text-sm text-ivory/60 file:mr-3 file:border file:border-champagne/40 file:bg-transparent file:px-3 file:py-2 file:text-xs file:uppercase file:tracking-widest2 file:text-champagne"
          />
        </label>
        {files.length > 0 && (
          <div className="border border-champagne/20 bg-navy-950/40 p-3">
            <p className="font-sans text-xs uppercase tracking-widest2 text-champagne">{files.length} photograph{files.length === 1 ? '' : 's'} selected</p>
            <p className="mt-1 font-serif text-xs text-ivory/50">{files.slice(0, 4).map((file) => file.name).join(' · ')}{files.length > 4 ? ` · +${files.length - 4} more` : ''}</p>
          </div>
        )}
        {busy && (
          <div className="space-y-2" aria-live="polite">
            <div className="flex justify-between font-sans text-xs uppercase tracking-widest2 text-champagne">
              <span>Uploading and sorting</span><span>{progress} / {files.length}</span>
            </div>
            <div className="h-1.5 overflow-hidden bg-ivory/10">
              <div className="h-full bg-champagne transition-all" style={{ width: `${files.length ? (progress / files.length) * 100 : 0}%` }} />
            </div>
            <p className="font-serif text-xs italic text-ivory/50">Keep this page open until the batch finishes.</p>
          </div>
        )}
        {finished && (
          <div className="space-y-2 border border-champagne/20 p-3">
            <p className="flex items-center gap-2 font-sans text-xs uppercase tracking-widest2 text-champagne"><CheckCircle2 className="h-4 w-4" /> {successes.length} photos added to the approval queue</p>
            {failures.length > 0 && <p className="flex items-center gap-2 font-sans text-xs text-amber-200"><AlertCircle className="h-4 w-4" /> {failures.length} could not be uploaded</p>}
            {failures.map((failure) => <p key={failure} className="font-serif text-xs text-amber-100/70">{failure}</p>)}
          </div>
        )}
        <p className="font-serif text-xs italic text-ivory/40">Photos are stored in the private family bucket and submitted for administrator approval. AI captioning uses the configured OpenAI API and may incur usage charges.</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => void uploadBatch()} disabled={busy || files.length === 0} className="btn-gold flex flex-1 items-center justify-center gap-2 disabled:opacity-50">
            <Sparkles className="h-4 w-4" /> {busy ? 'Working through the batch…' : 'Upload and sort photos'}
          </button>
          {finished ? (
            <button type="button" onClick={() => { reset(); onClose(); }} className="btn-ghost">Done</button>
          ) : (
            <button type="button" onClick={() => { if (!busy) onClose(); }} disabled={busy} className="btn-ghost disabled:opacity-50">Close</button>
          )}
        </div>
      </div>
    </Modal>
  );
}
