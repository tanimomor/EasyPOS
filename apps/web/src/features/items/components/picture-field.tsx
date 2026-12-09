import { IMAGE_TYPES } from '@easypos/shared';
import { Trash2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { toastError } from '@/shared/ui/toast';

interface Props {
  /** The saved picture, if any. */
  url: string;
  /** A newly chosen file, not sent yet. */
  file: File | null;
  onFile: (file: File | null) => void;
  onRemove: () => void;
}

/** Choose the picture of an item and see it. It is uploaded only when the item is saved. */
export function PictureField({ url, file, onFile, onRemove }: Props) {
  const preview = useMemo(() => (file && URL.createObjectURL ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const shown = preview || (file ? '' : url);

  return (
    <div className="picture">
      {shown ? <img className="picture__preview" src={shown} alt="Item picture" /> : <span className="picture__preview picture__preview--empty">{file ? file.name : 'No picture'}</span>}
      <Field label="Item Picture" hint="JPG, PNG or WEBP. It is saved when you submit the item.">
        {(id) => (
          <input
            id={id}
            className="input picture__input"
            type="file"
            accept={IMAGE_TYPES.join(',')}
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              if (!chosen) return;
              if (!(IMAGE_TYPES as readonly string[]).includes(chosen.type)) return toastError('Choose a JPG, PNG or WEBP picture.');
              onFile(chosen);
            }}
          />
        )}
      </Field>
      {(file || url) && (
        <Button variant="soft" small icon={<Trash2 size={14} />} onClick={() => (file ? onFile(null) : onRemove())}>
          Remove picture
        </Button>
      )}
    </div>
  );
}
