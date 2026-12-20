// 「新しいフォルダを作る」の枠を押すと開く窓。名前を入れて作る

import { useId, useState } from "react";

import Dialog from "../../components/Dialog/Dialog";
import Notice from "../../components/Notice/Notice";
import { messageFor } from "../../utils/messages";

type CreateFolderDialogProps = {
  // 作れたら null、作れなければ理由（messages.ts のコード）を返す
  onCreate: (name: string) => Promise<string | null>;
  onClose: () => void;
};

function CreateFolderDialog({ onCreate, onClose }: CreateFolderDialogProps) {
  const formId = useId();
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    const problem = await onCreate(name.trim());
    setIsSaving(false);
    if (problem) setErrorCode(problem);
    else onClose();
  };

  return (
    <Dialog
      title={messageFor("FOLDER_NEW")}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="Dialog-button" onClick={onClose}>
            {messageFor("CANCEL")}
          </button>
          <button
            type="submit"
            form={formId}
            className="Dialog-button is-primary"
            disabled={isSaving || name.trim() === ""}
          >
            {messageFor("FOLDER_CREATE")}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit}>
        <input
          className="MaterialPage-input"
          aria-label={messageFor("FOLDER_NEW_NAME")}
          placeholder={messageFor("FOLDER_NEW_NAME")}
          value={name}
          maxLength={255}
          autoFocus
          onChange={(event) => setName(event.target.value)}
        />
      </form>
      {errorCode && <Notice kind="error">{messageFor(errorCode)}</Notice>}
    </Dialog>
  );
}

export default CreateFolderDialog;
