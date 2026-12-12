import { Button, FileButton, Group, Text } from '@mantine/core';
import { IconDownload, IconUpload } from '@tabler/icons-react';
import { useRef, useState } from 'react';
import { track } from '../analytics';
import { useL } from '../i18n';
import { backupFileName, makeBackup, parseBackup } from '../state/backup';
import { useStore } from '../state/store';

type Message = { kind: 'saved' | 'added'; n: number } | { kind: 'nothingNew' | 'invalid' };

/** Saves all squads and settings to a JSON file and loads them back (e.g. in another browser). */
export function BackupControls() {
  const { t } = useL();
  const importBackup = useStore((s) => s.importBackup);
  const [message, setMessage] = useState<Message | null>(null);
  const resetRef = useRef<() => void>(null);

  const download = () => {
    const { squads, settings } = useStore.getState();
    const url = URL.createObjectURL(new Blob([makeBackup(squads, settings)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ kind: 'saved', n: squads.length });
    track('backup-export', { squads: squads.length });
  };

  const upload = async (file: File | null) => {
    if (!file) return;
    resetRef.current?.(); // allow picking the same file again
    const parsed = parseBackup(await file.text());
    if (!parsed) {
      setMessage({ kind: 'invalid' });
      track('backup-import', { result: 'invalid' });
      return;
    }
    const added = importBackup(parsed.squads, parsed.settings);
    setMessage(added ? { kind: 'added', n: added } : { kind: 'nothingNew' });
    track('backup-import', { result: added ? 'added' : 'nothing-new' });
  };

  // The message is stored as data, so it follows a language switch.
  const text = !message
    ? t.backup.hint
    : message.kind === 'saved'
      ? t.backup.saved(message.n)
      : message.kind === 'added'
        ? t.backup.added(message.n)
        : t.backup[message.kind];

  return (
    <div className="backup-controls">
      <Group gap="xs" grow>
        <Button size="compact-sm" variant="light" leftSection={<IconDownload size={14} />} onClick={download}>
          {t.backup.export}
        </Button>
        <FileButton onChange={upload} accept="application/json,.json" resetRef={resetRef}>
          {(props) => (
            <Button size="compact-sm" variant="light" leftSection={<IconUpload size={14} />} {...props}>
              {t.backup.import}
            </Button>
          )}
        </FileButton>
      </Group>
      <Text size="xs" c={message?.kind === 'invalid' ? 'red.4' : 'dimmed'} mt={6}>
        {text}
      </Text>
    </div>
  );
}
