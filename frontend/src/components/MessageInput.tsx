import { ImagePlus, Loader2, Send, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import toast from "react-hot-toast";

interface MessageInputProps {
  recipient: string;
  message: string;
  setMessage: (value: string) => void;
  handleMessageSend: (event: FormEvent<HTMLFormElement>, image?: File | null) => Promise<boolean>;
}

export default function MessageInput({ recipient, message, setMessage, handleMessageSend }: MessageInputProps) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => imageFile ? URL.createObjectURL(imageFile) : null, [imageFile]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!message.trim() && !imageFile) || isUploading) return;
    setUploading(true);
    try { if (await handleMessageSend(event, imageFile)) setImageFile(null); }
    finally { setUploading(false); }
  }

  return <form onSubmit={submit} className="composer">
    <div className="composer-inner">
      {preview && <div className="image-preview">
        <Image src={preview} unoptimized alt="Selected image" width={48} height={48} className="w-12 h-12 object-cover rounded-lg" />
        <span className="max-w-48 truncate">{imageFile?.name}</span>
        <button type="button" className="icon-button" aria-label="Remove image" onClick={() => setImageFile(null)}><X size={18} /></button>
      </div>}
      <div className="composer-field">
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" tabIndex={-1} disabled={isUploading} onChange={event => {
          const file = event.target.files?.[0];
          if (file && file.size > 5 * 1024 * 1024) toast.error("Choose an image smaller than 5 MB.");
          else if (file) setImageFile(file);
          event.target.value = "";
        }} />
        <input type="text" aria-label={"Message " + recipient} maxLength={5000} value={message} onChange={event => setMessage(event.target.value)} placeholder={imageFile ? "Add a caption" : "Enter message…"} />
        <button type="button" className="icon-button attach" aria-label="Attach image" title="Attach image" disabled={isUploading} onClick={() => fileRef.current?.click()}><ImagePlus size={21} /></button>
        <button type="submit" className="icon-button primary" aria-label="Send message" title="Send" disabled={(!message.trim() && !imageFile) || isUploading}>
          {isUploading ? <Loader2 size={20} className="animate-spin" /> : <Send size={19} />}
        </button>
      </div>
    </div>
  </form>;
}
