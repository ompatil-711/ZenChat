import { ImagePlus, Loader2, Send, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import toast from "react-hot-toast";

interface MessageInputProps {
  selectedUser: string | null;
  message: string;
  setMessage: (value: string) => void;
  handleMessageSend: (event: FormEvent<HTMLFormElement>, image?: File | null) => Promise<boolean>;
}

export default function MessageInput({ selectedUser, message, setMessage, handleMessageSend }: MessageInputProps) {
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

  if (!selectedUser) return null;
  return <form onSubmit={submit} className="composer-wrap">
    <div className="composer-inner">
      {preview && <div className="image-preview">
        <Image src={preview} unoptimized alt="Attachment preview" width={46} height={46} className="w-11 h-11 object-cover rounded-lg" />
        <span className="max-w-40 truncate">{imageFile?.name}</span>
        <button type="button" className="icon-button !w-7 !h-7 !rounded-lg" aria-label="Remove image" onClick={() => setImageFile(null)}><X size={14} /></button>
      </div>}
      <div className="composer-field">
        <button type="button" className="icon-button !border-0 !bg-transparent" aria-label="Attach image" title="Attach an image" disabled={isUploading} onClick={() => fileRef.current?.click()}><ImagePlus size={19} /></button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" tabIndex={-1} disabled={isUploading} onChange={event => {
          const file = event.target.files?.[0];
          if (file && file.size > 5 * 1024 * 1024) toast.error("Images must be under 5 MiB.");
          else if (file) setImageFile(file);
          event.target.value = "";
        }} />
        <input type="text" aria-label="Message" maxLength={5000} value={message} onChange={event => setMessage(event.target.value)} placeholder={imageFile ? "Add a caption..." : "Write a message..."} />
        <button type="submit" className="icon-button accent !w-11 !h-11" aria-label="Send message" disabled={(!message.trim() && !imageFile) || isUploading}>
          {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} />}
        </button>
      </div>
      <p className="hidden sm:block mt-2.5 text-center text-[.69rem]" style={{ color: "var(--faint)" }}>Press Enter to send · Share a thought, photo, or just a hello</p>
    </div>
  </form>;
}
