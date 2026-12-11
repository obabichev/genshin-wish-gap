import { CloseButton, Combobox, Group, InputBase, ScrollArea, Text, Tooltip, UnstyledButton, useCombobox } from '@mantine/core';
import { useMemo, useState } from 'react';
import { useL } from '../i18n';
import { priceOf, type PriceTable } from '../model/pricing';
import { characterById, charactersByRelease, ELEMENT_COLORS, elementIconUrl, ELEMENTS } from './catalog';
import { ItemIcon } from './ItemIcon';
import { Stars } from './Stars';

interface Props {
  label: string;
  placeholder: string;
  value?: string;
  onChange: (id: string | undefined) => void;
  table: PriceTable;
}

/** Character search with an element filter; the newest characters come first. */
export function CharacterPicker({ label, placeholder, value, onChange, table }: Props) {
  const { lang, t, fmt, name } = useL();
  const [search, setSearch] = useState('');
  const [element, setElement] = useState<string | null>(null);
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      setSearch('');
    },
  });

  const selected = value ? characterById.get(value) : undefined;
  const options = useMemo(() => {
    const q = search.trim().toLowerCase();
    return charactersByRelease(lang).filter(
      (c) => (!element || c.element === element) && (!q || `${c.name} ${c.nameRu ?? ''}`.toLowerCase().includes(q)),
    );
  }, [lang, element, search]);

  const pickElement = (next: string | null) => {
    setElement(next);
    combobox.resetSelectedOption();
  };

  return (
    <Combobox
      store={combobox}
      onOptionSubmit={(id) => {
        onChange(id);
        combobox.closeDropdown();
      }}
      transitionProps={{ transition: 'pop', duration: 120 }}
    >
      <Combobox.Target>
        <InputBase
          label={label}
          placeholder={combobox.dropdownOpened && selected ? name(selected) : placeholder}
          value={combobox.dropdownOpened ? search : selected ? name(selected) : ''}
          onChange={(e) => {
            combobox.openDropdown();
            combobox.updateSelectedOptionIndex();
            setSearch(e.currentTarget.value);
          }}
          onClick={() => combobox.openDropdown()}
          onFocus={() => combobox.openDropdown()}
          onBlur={() => combobox.closeDropdown()}
          rightSection={
            value ? (
              <CloseButton size="sm" aria-label={t.slot.clear} onMouseDown={(e) => e.preventDefault()} onClick={() => onChange(undefined)} />
            ) : (
              <Combobox.Chevron />
            )
          }
          rightSectionPointerEvents={value ? 'all' : 'none'}
        />
      </Combobox.Target>

      <Combobox.Dropdown>
        <Combobox.Header className="element-filter">
          <UnstyledButton
            className={`element-filter__all ${element === null ? 'is-active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pickElement(null)}
          >
            {t.slot.allElements}
          </UnstyledButton>
          {ELEMENTS.map((el) => (
            <Tooltip key={el} label={t.elements[el]} withinPortal={false} openDelay={300}>
              <UnstyledButton
                className={`element-filter__btn ${element === el ? 'is-active' : ''}`}
                style={{ '--el': ELEMENT_COLORS[el] } as React.CSSProperties}
                aria-label={t.elements[el]}
                aria-pressed={element === el}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickElement(element === el ? null : el)}
              >
                <img src={elementIconUrl(el)} alt="" />
              </UnstyledButton>
            </Tooltip>
          ))}
        </Combobox.Header>
        <Combobox.Options>
          <ScrollArea.Autosize mah={340} type="scroll">
            {options.length === 0 && <Combobox.Empty>{t.slot.nothingFound}</Combobox.Empty>}
            {options.map((c) => (
              <Combobox.Option value={c.id} key={c.id} active={c.id === value}>
                <Group gap="sm" wrap="nowrap" w="100%">
                  <ItemIcon id={c.id} size={34} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text size="sm" truncate>
                      {name(c)}
                    </Text>
                    <Group gap={4} wrap="nowrap">
                      <Stars count={c.rarity} />
                      {c.element && ELEMENT_COLORS[c.element] && <img className="option-element" src={elementIconUrl(c.element)} alt="" />}
                    </Group>
                  </div>
                  <Text size="xs" c="dimmed" ff="monospace">
                    {fmt.cost(priceOf(table, c.id, 1), table.settings.priceModel).value}
                  </Text>
                </Group>
              </Combobox.Option>
            ))}
          </ScrollArea.Autosize>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
