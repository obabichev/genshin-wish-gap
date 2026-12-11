import { Button, FileButton, Group, Text } from '@mantine/core';
import { IconDownload, IconUpload } from '@tabler/icons-react';
import { useRef, useState } from 'react';
import { backupFileName, makeBackup, parseBackup } from '../state/backup';
import { useStore } from '../state/store';
import { plural } from './format';

/** Saves all squads and settings to a JSON file and loads them back (e.g. in another browser). */
export function BackupControls() {
  const importBackup = useStore((s) => s.importBackup);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const resetRef = useRef<() => void>(null);

  const download = () => {
    const { squads, settings } = useStore.getState();
    const url = URL.createObjectURL(new Blob([makeBackup(squads, settings)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ text: `Сохранено отрядов: ${squads.length}` });
  };

  const upload = async (file: File | null) => {
    if (!file) return;
    resetRef.current?.(); // allow picking the same file again
    const parsed = parseBackup(await file.text());
    if (!parsed) {
      setMessage({ text: 'Это не файл с отрядами калькулятора', error: true });
      return;
    }
    const added = importBackup(parsed.squads, parsed.settings);
    setMessage({
      text: added
        ? `Добавлено ${added} ${plural(added, 'отряд', 'отряда', 'отрядов')}, настройки модели загружены`
        : 'Новых отрядов нет, настройки модели загружены',
    });
  };

  return (
    <div className="backup-controls">
      <Group gap="xs" grow>
        <Button size="compact-sm" variant="light" leftSection={<IconDownload size={14} />} onClick={download}>
          Экспорт
        </Button>
        <FileButton onChange={upload} accept="application/json,.json" resetRef={resetRef}>
          {(props) => (
            <Button size="compact-sm" variant="light" leftSection={<IconUpload size={14} />} {...props}>
              Импорт
            </Button>
          )}
        </FileButton>
      </Group>
      <Text size="xs" c={message?.error ? 'red.4' : 'dimmed'} mt={6}>
        {message?.text ?? 'Файл с отрядами и настройками — чтобы перенести их в другой браузер.'}
      </Text>
    </div>
  );
}
